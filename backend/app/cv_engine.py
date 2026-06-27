from __future__ import annotations

import json
import shutil
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from sklearn.cluster import MiniBatchKMeans

from . import config
from .schemas import ColorGroup, PatternType


@dataclass(frozen=True)
class AnalysisResult:
    quantized_rgb: np.ndarray
    color_groups: list[ColorGroup]
    detected_color_count: int


def create_session_id() -> str:
    return str(uuid.uuid4())


def session_dir(session_id: str) -> Path:
    try:
        parsed = uuid.UUID(session_id, version=4)
    except ValueError as exc:
        raise FileNotFoundError("Invalid session") from exc
    if str(parsed) != session_id.lower():
        raise FileNotFoundError("Invalid session")
    return config.SESSION_ROOT / session_id


def ensure_session(session_id: str) -> Path:
    path = session_dir(session_id)
    if not path.exists() or not path.is_dir():
        raise FileNotFoundError("Invalid session")
    return path


def cleanup_session(session_id: str) -> None:
    path = session_dir(session_id)
    if path.exists():
        shutil.rmtree(path)


def hex_to_rgb(value: str) -> tuple[int, int, int]:
    value = value.strip()
    if value.startswith("#"):
        value = value[1:]
    if len(value) != 6:
        raise ValueError("hex color must be six characters")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb: Iterable[int]) -> str:
    r, g, b = [int(np.clip(v, 0, 255)) for v in rgb]
    return f"#{r:02X}{g:02X}{b:02X}"


def load_rgb_image(path: Path) -> np.ndarray:
    with Image.open(path) as image:
        image.verify()
    with Image.open(path) as image:
        return np.array(image.convert("RGB"))


def save_rgb_image(array: np.ndarray, path: Path, dpi: int | None = None) -> None:
    image = Image.fromarray(array.astype(np.uint8), mode="RGB")
    kwargs = {"dpi": (dpi, dpi)} if dpi else {}
    image.save(path, **kwargs)


def save_mask(mask: np.ndarray, path: Path) -> None:
    Image.fromarray(mask.astype(np.uint8), mode="L").save(path)


def load_mask(path: Path) -> np.ndarray:
    with Image.open(path) as image:
        return np.array(image.convert("L"))


def rgb_to_lab_pixels(rgb: np.ndarray) -> np.ndarray:
    lab = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)
    return lab.reshape((-1, 3)).astype(np.float32)


def _sample_pixels(pixels: np.ndarray) -> np.ndarray:
    if len(pixels) <= config.CLUSTER_SAMPLE_SIZE:
        return pixels
    rng = np.random.default_rng(config.RANDOM_STATE)
    idx = rng.choice(len(pixels), config.CLUSTER_SAMPLE_SIZE, replace=False)
    return pixels[idx]


def choose_auto_k(lab_pixels: np.ndarray, min_k: int = 2, max_k: int = 12) -> int:
    sample = _sample_pixels(lab_pixels)
    max_k = min(max_k, len(sample))
    if max_k <= min_k:
        return max(min_k, max_k)

    inertias: list[float] = []
    ks = list(range(min_k, max_k + 1))
    for k in ks:
        model = MiniBatchKMeans(
            n_clusters=k,
            random_state=config.RANDOM_STATE,
            batch_size=4096,
            n_init=3,
            max_iter=80,
        )
        model.fit(sample)
        inertias.append(float(model.inertia_))

    if len(inertias) < 3:
        return ks[0]

    points = np.column_stack([np.array(ks, dtype=float), np.array(inertias, dtype=float)])
    start, end = points[0], points[-1]
    line = end - start
    line_norm = np.linalg.norm(line)
    if line_norm == 0:
        return ks[0]
    distances = np.abs(np.cross(line, start - points) / line_norm)
    return int(ks[int(np.argmax(distances))])


def quantize_image(rgb: np.ndarray, k: int) -> AnalysisResult:
    if k < 2:
        raise ValueError("k must be at least 2")

    h, w = rgb.shape[:2]
    lab_pixels = rgb_to_lab_pixels(rgb)
    sample = _sample_pixels(lab_pixels)
    model = MiniBatchKMeans(
        n_clusters=min(k, len(sample)),
        random_state=config.RANDOM_STATE,
        batch_size=4096,
        n_init=3,
        max_iter=120,
    )
    model.fit(sample)
    labels = model.predict(lab_pixels)
    centers_lab = np.clip(model.cluster_centers_, 0, 255).astype(np.uint8)
    centers_rgb = cv2.cvtColor(centers_lab.reshape(1, -1, 3), cv2.COLOR_LAB2RGB).reshape(-1, 3)

    counts = np.bincount(labels, minlength=len(centers_rgb))
    order = np.argsort(-counts)
    remap = {old: new for new, old in enumerate(order)}
    ordered_rgb = centers_rgb[order]
    quantized = ordered_rgb[np.vectorize(remap.get)(labels)].reshape(h, w, 3)

    total = h * w
    groups: list[ColorGroup] = []
    defaults: list[PatternType] = [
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
    for index, old_idx in enumerate(order):
        count = int(counts[old_idx])
        if count == 0:
            continue
        color_hex = rgb_to_hex(ordered_rgb[index])
        groups.append(
            ColorGroup(
                id=f"color-{index + 1}",
                color_hex=color_hex,
                color_name=f"Color {index + 1}",
                pixel_count=count,
                percentage=round(count / total * 100, 4),
                pattern=defaults[index % len(defaults)],
                density=0.85,
                stroke_width=1,
                is_ignored=False,
            )
        )

    return AnalysisResult(quantized.astype(np.uint8), groups, len(groups))


def analyze_image(rgb: np.ndarray, num_colors: int) -> AnalysisResult:
    return quantize_image(rgb, num_colors)


def detect_border_mask(rgb: np.ndarray) -> np.ndarray:
    """Detect likely printed map borders for a final visual overlay."""
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    blurred = cv2.GaussianBlur(gray, (3, 3), 0)
    edges = cv2.Canny(blurred, 50, 150)

    # Country borders on educational maps are often dark strokes. Keep them as
    # barriers even when both sides have identical or nearly identical colors.
    dark_lines = (gray < 50).astype(np.uint8) * 255
    kernel = np.ones((3, 3), np.uint8)
    dark_lines = cv2.morphologyEx(dark_lines, cv2.MORPH_OPEN, kernel)

    border_mask = cv2.bitwise_or(edges, dark_lines)
    return (border_mask > 0).astype(np.uint8) * 255


def write_analysis_metadata(path: Path, groups: list[ColorGroup]) -> None:
    data = [group.model_dump() for group in groups]
    (path / "palette.json").write_text(json.dumps(data, indent=2), encoding="utf-8")


def read_analysis_metadata(path: Path) -> list[ColorGroup]:
    palette_path = path / "palette.json"
    if not palette_path.exists():
        raise FileNotFoundError("Image has not been analyzed")
    return [ColorGroup(**item) for item in json.loads(palette_path.read_text(encoding="utf-8"))]


def _density_spacing(density: float, base_spacing: int = 12) -> int:
    return int(round(np.interp(density, [0.1, 1.0], [base_spacing + 8, max(6, base_spacing - 4)])))


def _pattern_defaults(pattern: PatternType, density: float, thickness: float, spacing: int | None) -> tuple[int, int]:
    base_spacing = {
        "horizontal_lines": 10,
        "vertical_lines": 10,
        "diagonal_lines_forward": 11,
        "diagonal_lines_backward": 11,
        "crosshatch_grid": 13,
        "diagonal_crosshatch": 15,
        "fine_dots": 8,
        "sparse_dots": 14,
        "dashes": 10,
        "bricks": 18,
        "checkerboard": 8,
        "zigzag": 12,
        "solid": 1,
    }.get(pattern, 12)
    resolved_spacing = spacing or _density_spacing(density, base_spacing)
    resolved_thickness = max(1, int(round(thickness)))
    if pattern in {"crosshatch_grid", "diagonal_crosshatch", "checkerboard", "bricks"}:
        resolved_thickness = min(resolved_thickness, 2)
    return resolved_spacing, resolved_thickness


def _line_mask(values: np.ndarray, spacing: int, thickness: int) -> np.ndarray:
    phase = np.mod(values, spacing)
    return (phase < thickness) | (phase > spacing - thickness)


def render_pattern_array(
    pattern: PatternType,
    size: tuple[int, int],
    fill_color: str = "#000000",
    background_color: str = "#FFFFFF",
    thickness: float = 2,
    spacing: int | None = None,
    density: float = 0.7,
) -> np.ndarray:
    w, h = size
    fill = np.array(hex_to_rgb(fill_color), dtype=np.uint8)
    background = np.array(hex_to_rgb(background_color), dtype=np.uint8)
    canvas = np.empty((h, w, 3), dtype=np.uint8)
    canvas[:] = background

    if pattern == "solid":
        canvas[:] = fill
        return canvas

    spacing, thickness = _pattern_defaults(pattern, density, thickness, spacing)
    y, x = np.indices((h, w))

    if pattern == "horizontal_lines":
        mask = _line_mask(y, spacing, thickness)
    elif pattern == "vertical_lines":
        mask = _line_mask(x, spacing, thickness)
    elif pattern == "diagonal_lines_forward":
        mask = _line_mask(x + y, spacing, thickness)
    elif pattern == "diagonal_lines_backward":
        mask = _line_mask(x - y, spacing, thickness)
    elif pattern == "crosshatch_grid":
        mask = _line_mask(x, spacing, thickness) | _line_mask(y, spacing, thickness)
    elif pattern == "diagonal_crosshatch":
        mask = _line_mask(x + y, spacing, thickness) | _line_mask(x - y, spacing, thickness)
    elif pattern == "fine_dots":
        radius = max(1.35, thickness * 0.78)
        cx = np.mod(x + spacing // 2, spacing) - spacing // 2
        cy = np.mod(y + spacing // 2, spacing) - spacing // 2
        mask = (cx * cx + cy * cy) <= radius * radius
    elif pattern == "sparse_dots":
        radius = max(2.0, thickness * 1.15)
        cx = np.mod(x + spacing // 2, spacing) - spacing // 2
        cy = np.mod(y + spacing // 2, spacing) - spacing // 2
        mask = (cx * cx + cy * cy) <= radius * radius
    elif pattern == "dashes":
        dash_length = max(5, int(round(spacing * 0.72)))
        mask = _line_mask(y, spacing, thickness) & (np.mod(x, spacing * 2) < dash_length)
    elif pattern == "bricks":
        brick_h = max(7, spacing // 2)
        brick_w = max(14, spacing)
        horizontal = _line_mask(y, brick_h, thickness)
        row = y // brick_h
        vertical_phase = np.mod(x + (row % 2) * (brick_w // 2), brick_w)
        vertical = (vertical_phase < thickness) & (np.mod(y, brick_h) < brick_h - thickness)
        mask = horizontal | vertical
    elif pattern == "checkerboard":
        cell = max(5, spacing // 2)
        mask = ((x // cell + y // cell) % 2) == 0
    elif pattern == "zigzag":
        period = max(8, spacing)
        amplitude = max(3, period // 3)
        center = np.mod(x, period)
        wave = np.where(center < period / 2, center, period - center)
        baseline = np.mod(y - np.round(wave * (amplitude / (period / 2))).astype(np.int32), period)
        mask = (baseline < thickness) | (baseline > period - thickness)
    else:
        mask = np.zeros((h, w), dtype=bool)

    canvas[mask] = fill
    return canvas


def generate_pattern_tile(
    pattern: PatternType,
    fill_color: str = "#000000",
    background_color: str = "#FFFFFF",
    thickness: float = 2,
    spacing: int | None = None,
    density: float = 0.7,
    tile_size: int = 32,
) -> Image.Image:
    array = render_pattern_array(
        pattern,
        (tile_size, tile_size),
        fill_color=fill_color,
        background_color=background_color,
        thickness=thickness,
        spacing=spacing,
        density=density,
    )
    return Image.fromarray(array, mode="RGB")


def _tiled_pattern(tile: Image.Image, size: tuple[int, int]) -> Image.Image:
    canvas = Image.new("RGB", size, "#FFFFFF")
    for y in range(0, size[1], tile.height):
        for x in range(0, size[0], tile.width):
            canvas.paste(tile, (x, y))
    return canvas


def _mask_for_color(quantized: np.ndarray, color_hex: str) -> np.ndarray:
    rgb = np.array(hex_to_rgb(color_hex), dtype=np.int32)
    delta = quantized.astype(np.int32) - rgb.reshape(1, 1, 3)
    return (np.sqrt(np.sum(delta * delta, axis=2)) <= 5).astype(np.uint8) * 255


def _label_map_for_groups(quantized: np.ndarray, color_groups: list[ColorGroup]) -> np.ndarray:
    label_map = np.full(quantized.shape[:2], -1, dtype=np.int32)
    for index, group in enumerate(color_groups):
        label_map[_mask_for_color(quantized, group.color_hex) > 0] = index
    return label_map


def _fill_unknown_labels_from_nearest(label_map: np.ndarray, unknown_mask: np.ndarray | None = None) -> np.ndarray:
    filled = label_map.copy()
    if unknown_mask is not None:
        filled[unknown_mask > 0] = -1

    unknown = filled < 0
    if not np.any(unknown) or not np.any(~unknown):
        return filled

    source = np.where(filled >= 0, 0, 255).astype(np.uint8)
    _, nearest_pixel_labels = cv2.distanceTransformWithLabels(
        source,
        cv2.DIST_L2,
        3,
        labelType=cv2.DIST_LABEL_PIXEL,
    )

    lookup = np.full(int(nearest_pixel_labels.max()) + 1, -1, dtype=np.int32)
    lookup[nearest_pixel_labels[filled >= 0]] = filled[filled >= 0]
    nearest_labels = lookup[nearest_pixel_labels[unknown]]
    valid = nearest_labels >= 0
    unknown_y, unknown_x = np.where(unknown)
    filled[unknown_y[valid], unknown_x[valid]] = nearest_labels[valid]
    return filled


def _skeletonize_mask(mask: np.ndarray) -> np.ndarray:
    image = (mask > 0).astype(np.uint8) * 255
    skeleton = np.zeros_like(image)
    element = cv2.getStructuringElement(cv2.MORPH_CROSS, (3, 3))

    while np.any(image):
        opened = cv2.morphologyEx(image, cv2.MORPH_OPEN, element)
        skeleton = cv2.bitwise_or(skeleton, cv2.subtract(image, opened))
        image = cv2.erode(image, element)

    return skeleton


def _shared_boundary_alpha(
    label_map: np.ndarray,
    border_width: float,
    border_mask: np.ndarray | None = None,
    supersample: int = 4,
) -> np.ndarray:
    if border_width <= 0:
        return np.zeros(label_map.shape, dtype=np.uint8)

    h, w = label_map.shape
    high_h, high_w = h * supersample, w * supersample
    seeds = np.zeros((high_h, high_w), dtype=np.uint8)
    known = label_map >= 0

    vertical_edges = (
        known[:, 1:]
        & known[:, :-1]
        & (label_map[:, 1:] != label_map[:, :-1])
    )
    if np.any(vertical_edges):
        vertical_high = np.repeat(vertical_edges, supersample, axis=0)
        for x in np.where(np.any(vertical_edges, axis=0))[0]:
            seeds[:, (x + 1) * supersample] = np.maximum(
                seeds[:, (x + 1) * supersample],
                vertical_high[:, x].astype(np.uint8) * 255,
            )

    horizontal_edges = (
        known[1:, :]
        & known[:-1, :]
        & (label_map[1:, :] != label_map[:-1, :])
    )
    if np.any(horizontal_edges):
        horizontal_high = np.repeat(horizontal_edges, supersample, axis=1)
        for y in np.where(np.any(horizontal_edges, axis=1))[0]:
            seeds[(y + 1) * supersample, :] = np.maximum(
                seeds[(y + 1) * supersample, :],
                horizontal_high[y, :].astype(np.uint8) * 255,
            )

    if border_mask is not None and np.any(border_mask):
        skeleton = _skeletonize_mask(border_mask)
        center_y, center_x = np.where(skeleton > 0)
        if len(center_y):
            seeds[center_y * supersample + supersample // 2, center_x * supersample + supersample // 2] = 255

    thickness = max(1, int(round(border_width * supersample)))
    if thickness > 1:
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (thickness, thickness))
        seeds = cv2.dilate(seeds, kernel)

    alpha = cv2.resize(seeds, (w, h), interpolation=cv2.INTER_AREA)
    return alpha.astype(np.uint8)


def _cap_tiny_component_border_alpha(
    alpha: np.ndarray,
    label_map: np.ndarray,
    border_width: float,
    max_average_alpha: float = 0.72,
) -> np.ndarray:
    capped = alpha.copy()
    if border_width <= 0:
        return capped

    area_threshold = max(32, int(round((border_width * 8) ** 2)))
    for label in np.unique(label_map):
        if label < 0:
            continue
        component_source = (label_map == label).astype(np.uint8)
        component_count, components = cv2.connectedComponents(component_source, connectivity=4)
        for component_id in range(1, component_count):
            component_mask = components == component_id
            area = int(np.count_nonzero(component_mask))
            if area == 0 or area > area_threshold:
                continue
            average_alpha = float(np.mean(capped[component_mask]) / 255.0)
            if average_alpha > max_average_alpha:
                scale = max_average_alpha / average_alpha
                capped[component_mask] = np.round(capped[component_mask].astype(np.float32) * scale).astype(np.uint8)

    return capped


def _blend_border(
    result_array: np.ndarray,
    alpha: np.ndarray,
    color: tuple[int, int, int],
) -> np.ndarray:
    if not np.any(alpha):
        return result_array
    opacity = (alpha.astype(np.float32) / 255.0)[..., None]
    border_color = np.array(color, dtype=np.float32).reshape(1, 1, 3)
    blended = result_array.astype(np.float32) * (1.0 - opacity) + border_color * opacity
    return np.clip(np.round(blended), 0, 255).astype(np.uint8)


def split_mask_by_borders(mask: np.ndarray, border_mask: np.ndarray | None = None) -> list[np.ndarray]:
    constrained = (mask > 0).astype(np.uint8)

    component_count, labels = cv2.connectedComponents(constrained, connectivity=4)
    components: list[np.ndarray] = []
    for label in range(1, component_count):
        component = (labels == label).astype(np.uint8) * 255
        if int(np.count_nonzero(component)) > 0:
            components.append(component)
    return components


def render_pattern_map(
    quantized_rgb: np.ndarray,
    color_groups: list[ColorGroup],
    border_width: float,
    output_path: Path,
    legend_path: Path,
    meaning_legend_path: Path | None = None,
    output_dpi: int = 300,
    border_mask: np.ndarray | None = None,
) -> dict[str, int]:
    import time

    timings: dict[str, int] = {}
    phase_started = time.perf_counter()
    h, w = quantized_rgb.shape[:2]
    result = Image.new("RGB", (w, h), "#FFFFFF")
    if border_mask is not None:
        border_mask = cv2.resize(border_mask, (w, h), interpolation=cv2.INTER_NEAREST)
        border_mask = (border_mask > 0).astype(np.uint8) * 255

    source_label_map = _label_map_for_groups(quantized_rgb, color_groups)
    fill_label_map = _fill_unknown_labels_from_nearest(source_label_map, border_mask)
    timings["label_maps"] = int((time.perf_counter() - phase_started) * 1000)

    phase_started = time.perf_counter()
    for group_index, group in enumerate(color_groups):
        mask = (fill_label_map == group_index).astype(np.uint8) * 255
        if not np.any(mask):
            continue

        if group.is_ignored:
            pattern_array = np.full((h, w, 3), 255, dtype=np.uint8)
        else:
            pattern_array = render_pattern_array(
                group.pattern,
                (w, h),
                fill_color=group.fill_color,
                background_color=group.background_color,
                thickness=group.stroke_width,
                spacing=group.spacing,
                density=group.density,
            )
        result.paste(Image.fromarray(pattern_array, mode="RGB"), (0, 0), Image.fromarray(mask, mode="L"))
    timings["pattern_fill"] = int((time.perf_counter() - phase_started) * 1000)

    result_array = np.array(result)
    phase_started = time.perf_counter()
    if border_width > 0:
        border_alpha = _shared_boundary_alpha(fill_label_map, border_width, border_mask=border_mask)
        border_alpha = _cap_tiny_component_border_alpha(border_alpha, fill_label_map, border_width)
        border_color = next((hex_to_rgb(group.border_color) for group in color_groups if not group.is_ignored), (0, 0, 0))
        result_array = _blend_border(result_array, border_alpha, border_color)
    timings["border_overlay"] = int((time.perf_counter() - phase_started) * 1000)

    phase_started = time.perf_counter()
    save_rgb_image(result_array, output_path, dpi=output_dpi)
    render_legend(color_groups, legend_path)
    if meaning_legend_path:
        render_meaning_legend(color_groups, meaning_legend_path)
    timings["encode_and_legend"] = int((time.perf_counter() - phase_started) * 1000)
    return timings


def render_legend(color_groups: list[ColorGroup], path: Path) -> None:
    row_h = 58
    width = 520
    height = max(row_h, 24 + len(color_groups) * row_h)
    image = Image.new("RGB", (width, height), "#FFFFFF")
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default()

    y = 12
    for group in color_groups:
        draw.rectangle([16, y + 6, 56, y + 46], fill=group.color_hex, outline="#111111")
        sample_tile = generate_pattern_tile(
            "solid" if group.is_ignored else group.pattern,
            fill_color=group.fill_color,
            background_color=group.background_color,
            thickness=group.stroke_width,
            spacing=group.spacing,
            density=group.density,
        )
        sample = _tiled_pattern(sample_tile, (84, 40))
        image.paste(sample, (76, y + 6))
        draw.rectangle([76, y + 6, 160, y + 46], outline="#111111")
        label = group.meaning or group.color_name or group.color_hex
        draw.text((176, y + 10), f"{group.color_hex}  {label}", fill="#111111", font=font)
        draw.text((176, y + 28), f"{group.percentage:.1f}% of image", fill="#555555", font=font)
        y += row_h

    image.save(path)


def render_meaning_legend(color_groups: list[ColorGroup], path: Path) -> None:
    groups = [group for group in color_groups if group.meaning]
    if not groups:
        return
    render_legend(groups, path)
