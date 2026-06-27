# MapPatterns Backend Overview

This backend is a FastAPI service for converting flat, color-coded map images into pattern-coded images and legends. Sessions are UUIDv4 folders under `static/sessions/<uuid>/` locally, or under the configured `MAP_PATTERNS_STATIC_DIR` on Render.

## Structure

- `app/main.py` defines the API routes, upload validation, static file serving, and download responses.
- `app/cv_engine.py` contains LAB color clustering, K selection, quantized previews, pattern tile generation, compositing, borders, legends, and session cleanup.
- `app/schemas.py` contains Pydantic request/response models matching the existing frontend plus the `/api/v1` prompt contract.
- `app/config.py` centralizes upload limits, color-count limits, and storage paths.
- `tests/` covers core CV behavior, stage 1, stage 2, and cleanup.

## API Routes

Frontend-compatible routes:

- `POST /api/upload`: multipart upload. Returns `job_id`, original image URL, dimensions, and file size.
- `POST /api/analyze`: JSON `{ "job_id": "...", "num_colors": 6, "auto_detect": true }`. Returns `color_groups` and a quantized preview URL.
- `POST /api/process`: accepts frontend `ColorGroup` settings and returns processed image and legend URLs.
- `GET /api/status/{job_id}`: returns current stateless job metadata.
- `GET /api/download/{job_id}`: downloads the processed map PNG.
- `GET /api/download/{job_id}/legend`: downloads the legend PNG.
- `GET /api/download/{job_id}/meaning-legend`: downloads the optional meaning legend PNG.
- `GET /health`: health check endpoint for deployment platforms.

Prompt routes:

- `POST /api/v1/process-stage1`: multipart upload with optional `k` or `num_colors`.
- `POST /api/v1/process-stage2?session_id=...`: JSON mapping from detected colors to pattern settings. Returns `pattern_map_url` and `legend_url`.

## Deployment configuration

Environment variables:

- `MAP_PATTERNS_STATIC_DIR`: directory mounted at `/static`; use `/var/data` on Render when a persistent disk is attached.
- `MAP_PATTERNS_CORS_ORIGINS`: comma-separated allowed frontend origins; use your Firebase Hosting domains in production.

## Validation

- Uploads over 15 MB return `413`.
- Non-PNG/JPEG uploads return `415`.
- Invalid sessions or invalid mapping/process payloads return `422`.

## Running Locally

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Run tests:

```bash
cd backend
pytest -v
```

Docker:

```bash
cd backend
docker build -t mappattern-api .
docker run -p 8000:8000 mappattern-api
```

Render:

Use the root `render.yaml` Blueprint or follow `../RENDER_DEPLOYMENT.md`.
