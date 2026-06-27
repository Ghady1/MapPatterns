import numpy as np

from app import cv_engine


def test_quantize_synthetic_image_detects_expected_clusters():
    image = np.zeros((40, 60, 3), dtype=np.uint8)
    image[:, :20] = [255, 0, 0]
    image[:, 20:40] = [0, 255, 0]
    image[:, 40:] = [0, 0, 255]

    result = cv_engine.quantize_image(image, 3)

    assert result.detected_color_count == 3
    assert len(result.color_groups) == 3
    assert sum(group.pixel_count for group in result.color_groups) == 40 * 60


def test_hex_rgb_conversion_is_correct_and_case_insensitive():
    assert cv_engine.hex_to_rgb("#ff00Aa") == (255, 0, 170)
    assert cv_engine.hex_to_rgb("FF00aa") == (255, 0, 170)
    assert cv_engine.rgb_to_hex((255, 0, 170)) == "#FF00AA"


def test_pattern_tile_can_repeat_without_blank_seams():
    tile = cv_engine.generate_pattern_tile(
        "diagonal_lines_forward",
        fill_color="#000000",
        background_color="#FFFFFF",
        thickness=2,
        spacing=8,
        tile_size=32,
    )
    repeated = cv_engine._tiled_pattern(tile, (64, 64))
    pixels = np.array(repeated)

    vertical_seam = pixels[:, 31:33]
    horizontal_seam = pixels[31:33, :]
    assert np.any(vertical_seam == 0)
    assert np.any(horizontal_seam == 0)
    assert np.any(pixels != 255)


def test_detected_border_mask_identifies_border_pixels():
    image = np.full((30, 50, 3), [255, 0, 0], dtype=np.uint8)
    image[:, 24:26] = [0, 0, 0]

    border_mask = cv_engine.detect_border_mask(image)

    assert np.count_nonzero(border_mask[:, 22:28]) > 0
    assert np.count_nonzero(border_mask) < border_mask.size // 2


def test_render_preserves_hard_border_between_same_color_regions(tmp_path):
    quantized = np.full((30, 50, 3), [255, 0, 0], dtype=np.uint8)
    border_mask = np.zeros((30, 50), dtype=np.uint8)
    border_mask[:, 24:26] = 255
    group = cv_engine.ColorGroup(
        id="color-1",
        color_hex="#FF0000",
        color_name="Red",
        pixel_count=1500,
        percentage=100,
        pattern="fine_dots",
        density=1,
        stroke_width=2,
    )

    output = tmp_path / "pattern.png"
    legend = tmp_path / "legend.png"
    cv_engine.render_pattern_map(
        quantized,
        [group],
        border_width=1,
        output_path=output,
        legend_path=legend,
        border_mask=border_mask,
    )

    rendered = np.array(cv_engine.load_rgb_image(output))
    assert np.mean(rendered[:, 24:26]) < np.mean(rendered[:, :24])
    assert np.any(rendered[:, :24] != 255)
    assert np.any(rendered[:, 26:] != 255)


def test_border_overlay_does_not_carve_fill_geometry(tmp_path):
    quantized = np.full((30, 50, 3), [255, 0, 0], dtype=np.uint8)
    border_mask = np.zeros((30, 50), dtype=np.uint8)
    border_mask[:, 24:26] = 255
    group = cv_engine.ColorGroup(
        id="color-1",
        color_hex="#FF0000",
        color_name="Red",
        pixel_count=1500,
        percentage=100,
        pattern="solid",
        fill_color="#888888",
        background_color="#888888",
        density=1,
        stroke_width=2,
    )

    output = tmp_path / "pattern.png"
    legend = tmp_path / "legend.png"
    cv_engine.render_pattern_map(
        quantized,
        [group],
        border_width=1,
        output_path=output,
        legend_path=legend,
        border_mask=border_mask,
    )

    rendered = np.array(cv_engine.load_rgb_image(output))
    assert np.all(rendered[:, :20] == [136, 136, 136])
    assert np.all(rendered[:, 30:] == [136, 136, 136])
    assert np.any(rendered[:, 24:26] != [136, 136, 136])
    assert not np.all(rendered[:, 24:26] == [0, 0, 0])


def test_detected_source_border_pixels_are_replaced_with_full_bleed_fills(tmp_path):
    quantized = np.zeros((20, 42, 3), dtype=np.uint8)
    quantized[:, :18] = [255, 0, 0]
    quantized[:, 18:24] = [0, 0, 0]
    quantized[:, 24:] = [0, 0, 255]
    border_mask = np.zeros((20, 42), dtype=np.uint8)
    border_mask[:, 18:24] = 255
    groups = [
        cv_engine.ColorGroup(
            id="color-1",
            color_hex="#FF0000",
            color_name="Red",
            pixel_count=360,
            percentage=50,
            pattern="solid",
            fill_color="#777777",
            background_color="#777777",
            density=1,
            stroke_width=2,
        ),
        cv_engine.ColorGroup(
            id="color-2",
            color_hex="#0000FF",
            color_name="Blue",
            pixel_count=360,
            percentage=50,
            pattern="solid",
            fill_color="#BBBBBB",
            background_color="#BBBBBB",
            density=1,
            stroke_width=2,
        ),
    ]

    output = tmp_path / "pattern.png"
    legend = tmp_path / "legend.png"
    cv_engine.render_pattern_map(
        quantized,
        groups,
        border_width=0,
        output_path=output,
        legend_path=legend,
        border_mask=border_mask,
    )

    rendered = np.array(cv_engine.load_rgb_image(output))
    assert not np.any(np.all(rendered[:, 18:24] == [255, 255, 255], axis=2))
    assert np.any(np.all(rendered[:, 18:24] == [119, 119, 119], axis=2))
    assert np.any(np.all(rendered[:, 18:24] == [187, 187, 187], axis=2))


def test_border_width_controls_reconstructed_border_overlay(tmp_path):
    quantized = np.zeros((30, 60, 3), dtype=np.uint8)
    quantized[:, :28] = [255, 0, 0]
    quantized[:, 28:32] = [0, 0, 0]
    quantized[:, 32:] = [0, 0, 255]
    border_mask = np.zeros((30, 60), dtype=np.uint8)
    border_mask[:, 28:32] = 255
    groups = [
        cv_engine.ColorGroup(
            id="color-1",
            color_hex="#FF0000",
            pixel_count=840,
            percentage=50,
            pattern="solid",
            fill_color="#FFFFFF",
            background_color="#FFFFFF",
        ),
        cv_engine.ColorGroup(
            id="color-2",
            color_hex="#0000FF",
            pixel_count=840,
            percentage=50,
            pattern="solid",
            fill_color="#FFFFFF",
            background_color="#FFFFFF",
        ),
    ]

    thin_output = tmp_path / "thin.png"
    thick_output = tmp_path / "thick.png"
    legend = tmp_path / "legend.png"
    cv_engine.render_pattern_map(
        quantized,
        groups,
        border_width=0.5,
        output_path=thin_output,
        legend_path=legend,
        border_mask=border_mask,
    )
    cv_engine.render_pattern_map(
        quantized,
        groups,
        border_width=4,
        output_path=thick_output,
        legend_path=legend,
        border_mask=border_mask,
    )

    thin = np.array(cv_engine.load_rgb_image(thin_output))
    thick = np.array(cv_engine.load_rgb_image(thick_output))
    assert np.count_nonzero(np.mean(thick, axis=2) < 240) > np.count_nonzero(np.mean(thin, axis=2) < 240)
    assert np.count_nonzero(np.mean(thin, axis=2) < 240) < np.count_nonzero(border_mask)


def test_tiny_component_keeps_visible_fill_under_border(tmp_path):
    quantized = np.zeros((15, 30, 3), dtype=np.uint8)
    quantized[:, :14] = [255, 0, 0]
    quantized[:, 14:16] = [0, 255, 0]
    quantized[:, 16:] = [0, 0, 255]
    groups = [
        cv_engine.ColorGroup(
            id="color-1",
            color_hex="#FF0000",
            pixel_count=210,
            percentage=45,
            pattern="solid",
            fill_color="#FFFFFF",
            background_color="#FFFFFF",
        ),
        cv_engine.ColorGroup(
            id="color-2",
            color_hex="#00FF00",
            pixel_count=30,
            percentage=10,
            pattern="solid",
            fill_color="#999999",
            background_color="#999999",
        ),
        cv_engine.ColorGroup(
            id="color-3",
            color_hex="#0000FF",
            pixel_count=210,
            percentage=45,
            pattern="solid",
            fill_color="#FFFFFF",
            background_color="#FFFFFF",
        ),
    ]

    output = tmp_path / "pattern.png"
    legend = tmp_path / "legend.png"
    cv_engine.render_pattern_map(
        quantized,
        groups,
        border_width=6,
        output_path=output,
        legend_path=legend,
    )

    rendered = np.array(cv_engine.load_rgb_image(output))
    tiny_country_pixels = rendered[:, 14:16]
    assert not np.all(tiny_country_pixels == [0, 0, 0])
    assert np.mean(tiny_country_pixels) > 40
