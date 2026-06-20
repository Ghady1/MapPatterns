from io import BytesIO
from pathlib import Path
from uuid import UUID

from fastapi.testclient import TestClient
from PIL import Image

from app import config, cv_engine
from app.main import app


client = TestClient(app)


def _mock_image() -> bytes:
    image = Image.new("RGB", (32, 24), "#FF0000")
    for x in range(16, 32):
        for y in range(24):
            image.putpixel((x, y), (0, 0, 255))
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


def test_stage1_accepts_mock_image_and_returns_session_and_palette(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "SESSION_ROOT", tmp_path)
    response = client.post(
        "/api/v1/process-stage1",
        files={"file": ("map.png", _mock_image(), "image/png")},
        data={"k": "2", "auto_detect": "false"},
    )

    assert response.status_code == 200
    body = response.json()
    UUID(body["session_id"], version=4)
    assert len(body["detected_colors"]) == 2
    assert body["preview_url"].endswith("/quantized_preview.png")
    assert (tmp_path / body["session_id"] / "quantized_preview.png").exists()


def test_stage2_accepts_mapping_payload_and_produces_files(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "SESSION_ROOT", tmp_path)
    stage1 = client.post(
        "/api/v1/process-stage1",
        files={"file": ("map.png", _mock_image(), "image/png")},
        data={"k": "2"},
    )
    session_id = stage1.json()["session_id"]
    color = stage1.json()["detected_colors"][0]["hex"]

    response = client.post(
        f"/api/v1/process-stage2?session_id={session_id}",
        json={
            "mappings": {
                color: {
                    "pattern_type": "diagonal_stripes",
                    "fill_color": "#000000",
                    "background_color": "#FFFFFF",
                    "thickness": 3,
                    "spacing": 8,
                    "border_thickness": 1,
                    "border_color": "#000000",
                }
            }
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["pattern_map_url"].endswith("/pattern_map.png")
    assert body["legend_url"].endswith("/legend.png")
    assert (tmp_path / session_id / "pattern_map.png").exists()
    assert (tmp_path / session_id / "legend.png").exists()


def test_session_cleanup_deletes_session_directory(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "SESSION_ROOT", tmp_path)
    session_id = cv_engine.create_session_id()
    path = tmp_path / session_id
    path.mkdir()
    (path / "marker.txt").write_text("x", encoding="utf-8")

    cv_engine.cleanup_session(session_id)

    assert not Path(path).exists()
