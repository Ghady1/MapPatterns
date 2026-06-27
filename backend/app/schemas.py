from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


HEX_RE = r"^#[0-9a-fA-F]{6}$"
PatternType = Literal[
    "solid",
    "horizontal_lines",
    "vertical_lines",
    "diagonal_lines_forward",
    "diagonal_lines_backward",
    "crosshatch_grid",
    "diagonal_crosshatch",
    "fine_dots",
    "sparse_dots",
    "dashes",
    "bricks",
    "checkerboard",
    "zigzag",
]


class ColorGroup(BaseModel):
    id: str
    color_hex: str = Field(pattern=HEX_RE)
    color_name: str | None = None
    pixel_count: int = Field(ge=0)
    percentage: float = Field(ge=0, le=100)
    pattern: PatternType = "fine_dots"
    density: float = Field(default=0.85, ge=0.1, le=1.0)
    stroke_width: float = Field(default=1, ge=0.1, le=20)
    is_ignored: bool = False
    meaning: str | None = None
    fill_color: str = Field(default="#000000", pattern=HEX_RE)
    background_color: str = Field(default="#FFFFFF", pattern=HEX_RE)
    spacing: int | None = Field(default=None, ge=2, le=64)
    border_color: str = Field(default="#000000", pattern=HEX_RE)

    @field_validator("color_hex")
    @classmethod
    def normalize_hex(cls, value: str) -> str:
        return value.upper()


class LegendEntry(BaseModel):
    color_hex: str = Field(pattern=HEX_RE)
    meaning: str
    matched_color_group_id: str | None = None

    @field_validator("color_hex")
    @classmethod
    def normalize_hex(cls, value: str) -> str:
        return value.upper()


class UploadResponse(BaseModel):
    job_id: str
    original_image_url: str
    uploaded_at: datetime
    width: int
    height: int
    file_size: int
    message: str


class AnalyzeRequest(BaseModel):
    job_id: str
    num_colors: int = Field(default=6, ge=2, le=14)


class AnalyzeResponse(BaseModel):
    job_id: str
    color_groups: list[ColorGroup]
    preview_url: str
    analysis_time_ms: int
    detected_color_count: int | None
    timings_ms: dict[str, int] | None = None
    legend_detected: bool = False
    input_legend_entries: list[LegendEntry] = Field(default_factory=list)


class ProcessRequest(BaseModel):
    job_id: str
    color_groups: list[ColorGroup] = Field(min_length=1)
    border_width: float = Field(default=1, ge=0, le=20)
    preserve_text: bool = False
    output_dpi: int = Field(default=300, ge=72, le=1200)
    input_legend_entries: list[LegendEntry] = Field(default_factory=list)


class ProcessResponse(BaseModel):
    job_id: str
    status: Literal["pending", "processing", "completed", "failed"]
    preview_url: str | None
    download_url: str | None
    legend_url: str | None
    meaning_legend_url: str | None
    revision: int | None
    processing_time_ms: int | None
    timings_ms: dict[str, int] | None = None
    error_message: str | None


class JobStatusResponse(BaseModel):
    job_id: str
    status: Literal["pending", "processing", "completed", "failed"]
    progress: int
    current_step: str | None
    preview_url: str | None
    download_url: str | None
    error_message: str | None
    created_at: datetime
    updated_at: datetime


class V1Mapping(BaseModel):
    pattern_type: PatternType = "fine_dots"
    fill_color: str = Field(default="#000000", pattern=HEX_RE)
    background_color: str = Field(default="#FFFFFF", pattern=HEX_RE)
    thickness: int = Field(default=3, ge=1, le=20)
    spacing: int = Field(default=12, ge=2, le=64)
    border_thickness: int = Field(default=1, ge=0, le=20)
    border_color: str = Field(default="#000000", pattern=HEX_RE)
    label: str | None = None


class V1Stage2Request(BaseModel):
    mappings: dict[str, V1Mapping] = Field(min_length=1)

    @field_validator("mappings")
    @classmethod
    def validate_mapping_keys(cls, value: dict[str, V1Mapping]) -> dict[str, V1Mapping]:
        for key in value:
            if not isinstance(key, str) or len(key) != 7 or not key.startswith("#"):
                raise ValueError("mapping keys must be #RRGGBB colors")
            int(key[1:], 16)
        return {key.upper(): mapping for key, mapping in value.items()}


class V1Stage1Response(BaseModel):
    session_id: str
    detected_colors: list[dict[str, float | int | str]]
    preview_url: str
