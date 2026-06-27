from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path

import aiofiles
from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError

from . import config, cv_engine
from .schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    ColorGroup,
    JobStatusResponse,
    ProcessRequest,
    ProcessResponse,
    UploadResponse,
    V1Stage1Response,
    V1Stage2Request,
)


config.ensure_storage()

app = FastAPI(title="MapPatterns API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.mount("/static", StaticFiles(directory=config.STATIC_DIR), name="static")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _url(job_id: str, filename: str) -> str:
    return f"/static/sessions/{job_id}/{filename}"


def _metadata_path(path: Path) -> Path:
    return path / "job.json"


def _write_job(path: Path, data: dict) -> None:
    payload = {**data, "updated_at": _now().isoformat()}
    if "created_at" not in payload:
        payload["created_at"] = payload["updated_at"]
    _metadata_path(path).write_text(json.dumps(payload, indent=2), encoding="utf-8")


def _read_job(path: Path) -> dict:
    meta = _metadata_path(path)
    if not meta.exists():
        raise FileNotFoundError("Invalid session")
    return json.loads(meta.read_text(encoding="utf-8"))


def _session_or_422(job_id: str) -> Path:
    try:
        return cv_engine.ensure_session(job_id)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=422, detail="Invalid session") from exc


async def _save_upload(file: UploadFile, destination: Path) -> int:
    size = 0
    async with aiofiles.open(destination, "wb") as out:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > config.MAX_UPLOAD_SIZE:
                await out.close()
                destination.unlink(missing_ok=True)
                raise HTTPException(status_code=413, detail="Upload exceeds 15 MB")
            await out.write(chunk)
    return size


def _validate_upload_metadata(file: UploadFile) -> None:
    suffix = Path(file.filename or "").suffix.lower()
    if file.content_type not in config.ALLOWED_CONTENT_TYPES or suffix not in config.ALLOWED_SUFFIXES:
        raise HTTPException(status_code=415, detail="File must be a PNG or JPEG image")


def _validate_image(path: Path) -> tuple[int, int]:
    try:
        with Image.open(path) as image:
            image.verify()
        with Image.open(path) as image:
            if image.format not in {"PNG", "JPEG"}:
                raise HTTPException(status_code=415, detail="File must be a PNG or JPEG image")
            return image.size
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(status_code=415, detail="File must be a valid PNG or JPEG image") from exc


async def _create_session_from_upload(file: UploadFile) -> tuple[str, Path, int, int, int]:
    _validate_upload_metadata(file)
    job_id = cv_engine.create_session_id()
    path = config.SESSION_ROOT / job_id
    path.mkdir(parents=True)
    original_path = path / "original.png"
    size = await _save_upload(file, original_path)
    width, height = _validate_image(original_path)
    _write_job(
        path,
        {
            "job_id": job_id,
            "status": "pending",
            "progress": 20,
            "current_step": "uploaded",
            "original_image_url": _url(job_id, "original.png"),
            "preview_url": None,
            "download_url": None,
            "legend_url": None,
            "meaning_legend_url": None,
            "error_message": None,
            "revision": 0,
            "file_size": size,
            "width": width,
            "height": height,
        },
    )
    return job_id, path, width, height, size


def _analyze_session(path: Path, job_id: str, num_colors: int) -> AnalyzeResponse:
    started = time.perf_counter()
    timings: dict[str, int] = {}

    phase_started = time.perf_counter()
    rgb = cv_engine.load_rgb_image(path / "original.png")
    timings["load_image"] = int((time.perf_counter() - phase_started) * 1000)

    phase_started = time.perf_counter()
    result = cv_engine.analyze_image(rgb, num_colors=num_colors)
    timings["color_quantization"] = int((time.perf_counter() - phase_started) * 1000)

    phase_started = time.perf_counter()
    border_mask = cv_engine.detect_border_mask(rgb)
    timings["border_detection"] = int((time.perf_counter() - phase_started) * 1000)

    phase_started = time.perf_counter()
    cv_engine.save_rgb_image(result.quantized_rgb, path / "quantized_preview.png")
    cv_engine.save_mask(border_mask, path / "border_mask.png")
    cv_engine.write_analysis_metadata(path, result.color_groups)
    timings["write_outputs"] = int((time.perf_counter() - phase_started) * 1000)

    elapsed_ms = int((time.perf_counter() - started) * 1000)
    job = _read_job(path)
    _write_job(
        path,
        {
            **job,
            "status": "completed",
            "progress": 60,
            "current_step": "analyzed",
            "preview_url": _url(job_id, "quantized_preview.png"),
            "revision": int(job.get("revision", 0)) + 1,
            "analysis_timings_ms": timings,
        },
    )
    return AnalyzeResponse(
        job_id=job_id,
        color_groups=result.color_groups,
        preview_url=_url(job_id, "quantized_preview.png"),
        analysis_time_ms=elapsed_ms,
        detected_color_count=None,
        timings_ms=timings,
        legend_detected=False,
        input_legend_entries=[],
    )


def _process_session(path: Path, request: ProcessRequest) -> ProcessResponse:
    started = time.perf_counter()
    phase_started = time.perf_counter()
    quantized_path = path / "quantized_preview.png"
    if not quantized_path.exists():
        raise HTTPException(status_code=422, detail="Invalid session: run analysis before processing")

    quantized_rgb = cv_engine.load_rgb_image(quantized_path)
    border_mask_path = path / "border_mask.png"
    border_mask = cv_engine.load_mask(border_mask_path) if border_mask_path.exists() else None
    load_ms = int((time.perf_counter() - phase_started) * 1000)
    output_path = path / "pattern_map.png"
    legend_path = path / "legend.png"
    meaning_legend_path = path / "meaning_legend.png"
    render_timings = cv_engine.render_pattern_map(
        quantized_rgb,
        request.color_groups,
        border_width=request.border_width,
        output_path=output_path,
        legend_path=legend_path,
        meaning_legend_path=meaning_legend_path,
        output_dpi=request.output_dpi,
        border_mask=border_mask,
    )

    job = _read_job(path)
    revision = int(job.get("revision", 0)) + 1
    processing_ms = int((time.perf_counter() - started) * 1000)
    timings = {
        "load_quantized_and_border": load_ms,
        **render_timings,
    }
    meaning_url = _url(request.job_id, "meaning_legend.png") if meaning_legend_path.exists() else None
    _write_job(
        path,
        {
            **job,
            "status": "completed",
            "progress": 100,
            "current_step": "processed",
            "preview_url": _url(request.job_id, "pattern_map.png"),
            "download_url": _url(request.job_id, "pattern_map.png"),
            "legend_url": _url(request.job_id, "legend.png"),
            "meaning_legend_url": meaning_url,
            "revision": revision,
            "processing_timings_ms": timings,
        },
    )
    return ProcessResponse(
        job_id=request.job_id,
        status="completed",
        preview_url=_url(request.job_id, "pattern_map.png"),
        download_url=_url(request.job_id, "pattern_map.png"),
        legend_url=_url(request.job_id, "legend.png"),
        meaning_legend_url=meaning_url,
        revision=revision,
        processing_time_ms=processing_ms,
        timings_ms=timings,
        error_message=None,
    )


@app.post("/api/upload", response_model=UploadResponse)
async def upload_image(file: UploadFile = File(...)) -> UploadResponse:
    job_id, _, width, height, size = await _create_session_from_upload(file)
    return UploadResponse(
        job_id=job_id,
        original_image_url=_url(job_id, "original.png"),
        uploaded_at=_now(),
        width=width,
        height=height,
        file_size=size,
        message="Upload successful",
    )


@app.post("/api/analyze", response_model=AnalyzeResponse)
async def analyze_image(request: AnalyzeRequest) -> AnalyzeResponse:
    path = _session_or_422(request.job_id)
    return _analyze_session(path, request.job_id, request.num_colors)


@app.post("/api/process", response_model=ProcessResponse)
async def process_image(request: ProcessRequest) -> ProcessResponse:
    path = _session_or_422(request.job_id)
    return _process_session(path, request)


@app.get("/api/status/{job_id}", response_model=JobStatusResponse)
async def get_status(job_id: str) -> JobStatusResponse:
    path = _session_or_422(job_id)
    job = _read_job(path)
    return JobStatusResponse(
        job_id=job_id,
        status=job.get("status", "pending"),
        progress=job.get("progress", 0),
        current_step=job.get("current_step"),
        preview_url=job.get("preview_url"),
        download_url=job.get("download_url"),
        error_message=job.get("error_message"),
        created_at=datetime.fromisoformat(job["created_at"]),
        updated_at=datetime.fromisoformat(job["updated_at"]),
    )


@app.get("/api/download/{job_id}")
async def download_image(job_id: str) -> FileResponse:
    path = _session_or_422(job_id)
    file_path = path / "pattern_map.png"
    if not file_path.exists():
        raise HTTPException(status_code=422, detail="No processed image exists for this session")
    return FileResponse(file_path, media_type="image/png", filename=f"map_patterns_{job_id[:8]}.png")


@app.get("/api/download/{job_id}/legend")
async def download_legend(job_id: str) -> FileResponse:
    path = _session_or_422(job_id)
    file_path = path / "legend.png"
    if not file_path.exists():
        raise HTTPException(status_code=422, detail="No legend exists for this session")
    return FileResponse(file_path, media_type="image/png", filename=f"map_patterns_legend_{job_id[:8]}.png")


@app.get("/api/download/{job_id}/meaning-legend")
async def download_meaning_legend(job_id: str) -> FileResponse:
    path = _session_or_422(job_id)
    file_path = path / "meaning_legend.png"
    if not file_path.exists():
        raise HTTPException(status_code=422, detail="No meaning legend exists for this session")
    return FileResponse(file_path, media_type="image/png", filename=f"map_patterns_meaning_legend_{job_id[:8]}.png")


@app.post("/api/v1/process-stage1", response_model=V1Stage1Response)
async def process_stage1(
    file: UploadFile = File(...),
    k: int | None = Form(default=None, ge=config.MIN_COLORS, le=config.MAX_COLORS),
    num_colors: int | None = Form(default=None, ge=config.MIN_COLORS, le=config.MAX_COLORS),
) -> V1Stage1Response:
    job_id, path, _, _, _ = await _create_session_from_upload(file)
    chosen_k = k or num_colors or 6
    response = _analyze_session(path, job_id, chosen_k)
    return V1Stage1Response(
        session_id=job_id,
        detected_colors=[
            {
                "hex": group.color_hex,
                "percentage": group.percentage,
                "pixel_count": group.pixel_count,
            }
            for group in response.color_groups
        ],
        preview_url=response.preview_url,
    )


@app.post("/api/v1/process-stage2")
async def process_stage2(
    payload: V1Stage2Request,
    session_id: str = Query(...),
) -> dict[str, str]:
    path = _session_or_422(session_id)
    palette = cv_engine.read_analysis_metadata(path)
    groups: list[ColorGroup] = []
    for group in palette:
        mapping = payload.mappings.get(group.color_hex.upper())
        if mapping:
            groups.append(
                group.model_copy(
                    update={
                        "pattern": mapping.pattern_type,
                        "density": 0.7,
                        "stroke_width": mapping.thickness,
                        "fill_color": mapping.fill_color.upper(),
                        "background_color": mapping.background_color.upper(),
                        "spacing": mapping.spacing,
                        "border_color": mapping.border_color.upper(),
                        "meaning": mapping.label,
                    }
                )
            )
        else:
            groups.append(group)

    border_width = max((mapping.border_thickness for mapping in payload.mappings.values()), default=1)
    response = _process_session(
        path,
        ProcessRequest(
            job_id=session_id,
            color_groups=groups,
            border_width=border_width,
            preserve_text=False,
            output_dpi=300,
        ),
    )
    return {
        "pattern_map_url": response.download_url or "",
        "legend_url": response.legend_url or "",
    }
