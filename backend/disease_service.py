"""
AgriSense AI — Plant Leaf Image Validation & Visual Stress Screening Service

IMPORTANT MODEL LIMITATION:
No trained CNN / deep-learning plant disease classifier is present in backend/models/.
Therefore, this service performs:
1. File integrity, format, resolution, brightness, contrast, and blur validation.
2. Plant foliage vs. non-plant image rejection (rejects humans, animals, soil, objects).
3. Objective visual leaf-color screening (healthy green vs. chlorosis/necrosis area %).
It NEVER pretends to diagnose specific fungal/bacterial diseases (e.g., Early Blight)
from color heuristics alone, and NEVER fabricates ML confidence scores.
"""

import io
try:
    from PIL import Image, ImageOps
    _PIL_AVAILABLE = True
except ImportError:
    _PIL_AVAILABLE = False
import numpy as np

SUPPORTED_CROPS = (
    "tomato",
    "cotton",
    "soybean",
    "wheat",
    "rice",
    "onion",
    "grapes",
    "sugarcane",
)

SUPPORTED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP", "BMP", "TIFF"}

# Reference-only common crop conditions (never presented as confirmed diagnoses)
REFERENCE_CONDITIONS = {
    "tomato": "Common tomato leaf issues in Maharashtra include Early Blight, Late Blight, and Leaf Curl Virus.",
    "cotton": "Common cotton leaf issues include Bacterial Blight, Leaf Curl, and sucking pest yellowing.",
    "soybean": "Common soybean leaf issues include Soybean Rust and Yellow Mosaic Virus.",
    "wheat": "Common wheat leaf issues include Yellow/Stripe Rust and Powdery Mildew.",
    "rice": "Common paddy leaf issues include Rice Blast and Bacterial Leaf Blight.",
    "onion": "Common onion leaf issues include Purple Blotch and Stemphylium Blight.",
    "grapes": "Common grapevine leaf issues include Downy Mildew and Powdery Mildew.",
    "sugarcane": "Common sugarcane issues include Red Rot and foliar nutrient chlorosis.",
}


def _rgb_to_hsv_arrays(arr: np.ndarray):
    """Vectorized RGB [0..255] -> H [0..360], S [0..1], V [0..1]."""
    norm = arr / 255.0
    r, g, b = norm[:, :, 0], norm[:, :, 1], norm[:, :, 2]
    cmax = np.maximum(np.maximum(r, g), b)
    cmin = np.minimum(np.minimum(r, g), b)
    delta = cmax - cmin

    h = np.zeros_like(cmax)
    nonzero = delta > 1e-6

    mask_r = nonzero & (cmax == r)
    mask_g = nonzero & (cmax == g)
    mask_b = nonzero & (cmax == b)

    h[mask_r] = 60.0 * (((g[mask_r] - b[mask_r]) / delta[mask_r]) % 6.0)
    h[mask_g] = 60.0 * (((b[mask_g] - r[mask_g]) / delta[mask_g]) + 2.0)
    h[mask_b] = 60.0 * (((r[mask_b] - g[mask_b]) / delta[mask_b]) + 4.0)

    s = np.where(cmax > 1e-6, delta / np.maximum(cmax, 1e-6), 0.0)
    v = cmax
    return h, s, v


def _laplacian_variance(gray: np.ndarray) -> float:
    """Discrete 3x3 Laplacian variance to measure image sharpness / blur."""
    center = gray[1:-1, 1:-1]
    lap = (
        gray[:-2, 1:-1]
        + gray[2:, 1:-1]
        + gray[1:-1, :-2]
        + gray[1:-1, 2:]
        - 4.0 * center
    )
    return float(np.var(lap))


def _invalid_response(
    status: str,
    crop_display: str,
    reason: str,
    detected_category: str = None,
    guidance: str = None,
    quality_metrics: dict = None,
) -> dict:
    return {
        "valid": False,
        "status": status,
        "crop": crop_display,
        "disease_name": None,
        "disease_name_hindi": None,
        "is_healthy": False,
        "confidence": None,
        "severity": None,
        "affected_area_pct": None,
        "pathogen_type": None,
        "detected_category": detected_category,
        "reason": reason,
        "guidance": guidance
        or "Upload a clear, well-lit close-up photo of a single crop leaf filling most of the frame.",
        "symptoms": None,
        "causes": None,
        "chemical_treatment": None,
        "organic_treatment": None,
        "preventive_measures": None,
        "next_steps": [
            "Hold your phone 15-25 cm away from a single leaf in natural daylight.",
            "Keep the leaf centered and in sharp focus, avoiding dark shadows or soil backgrounds.",
        ],
        "quality_metrics": quality_metrics or {},
    }


def analyze_leaf_image(image_bytes: bytes, crop: str = "general") -> dict:
    """
    Validate image integrity, quality, and plant foliage presence (including yellow/dry
    leaves), then perform honest visual stress screening without fabricating specific
    pathogen diagnoses or fake ML confidence scores.
    """
    if not _PIL_AVAILABLE:
        raise RuntimeError("Image analysis library missing. Please install Pillow.")

    if not image_bytes:
        raise ValueError("Uploaded image is empty.")

    # 1. Verify image integrity & supported format
    try:
        probe = Image.open(io.BytesIO(image_bytes))
        fmt = (probe.format or "").upper()
        probe.verify()
    except Exception:
        raise ValueError("Corrupted or unreadable image file. Please upload a valid JPG, PNG, or WEBP photo.")

    if fmt and fmt not in SUPPORTED_IMAGE_FORMATS:
        raise ValueError(f"Unsupported image format ({fmt}). Please upload a JPG, PNG, or WEBP photo.")

    try:
        img = Image.open(io.BytesIO(image_bytes))
        img = ImageOps.exif_transpose(img).convert("RGB")
    except Exception:
        raise ValueError("Could not decode image pixels. Please upload a valid JPG, PNG, or WEBP photo.")

    width, height = img.size
    crop_clean = (crop or "general").strip().lower()
    crop_display = crop_clean.capitalize() if crop_clean else "General"

    # 2. Check supported crop BEFORE making any prediction
    if crop_clean != "general" and crop_clean not in SUPPORTED_CROPS:
        return _invalid_response(
            status="unsupported_crop",
            crop_display=crop_display,
            detected_category="Unsupported crop selection",
            reason=f"'{crop_display}' is not currently supported by AgriSense leaf screening.",
            guidance=(
                "Supported crops are: Tomato, Cotton, Soybean, Wheat, Rice, Onion, Grapes, and Sugarcane. "
                "Please consult your local Krishi Vigyan Kendra (KVK) for other crops."
            ),
        )

    # 3. Minimum resolution check
    if width < 64 or height < 64:
        return _invalid_response(
            status="poor_quality",
            crop_display=crop_display,
            detected_category="Low resolution image",
            reason=f"Image resolution ({width}x{height}px) is too small for leaf analysis.",
            guidance="Please upload a higher-resolution photo (at least 256x256 pixels).",
            quality_metrics={"width": width, "height": height},
        )

    # 4. Resize to 256x256 for consistent metric computation
    img_resized = img.resize((256, 256), Image.Resampling.BILINEAR)
    arr = np.array(img_resized, dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    gray = 0.299 * r + 0.587 * g + 0.114 * b

    mean_luma = float(np.mean(gray))
    std_luma = float(np.std(gray))
    blur_score = _laplacian_variance(gray)

    quality_metrics = {
        "width": width,
        "height": height,
        "brightness": round(mean_luma, 1),
        "contrast": round(std_luma, 1),
        "sharpness": round(blur_score, 1),
    }

    # 5. Image quality checks (too dark, overexposed/blank, flat, or blurry)
    if mean_luma < 30.0:
        return _invalid_response(
            status="poor_quality",
            crop_display=crop_display,
            detected_category="Dark / underexposed image",
            reason="The uploaded photo is too dark to inspect leaf color or spots.",
            guidance="Take the photo in bright daylight without covering the leaf with your shadow.",
            quality_metrics=quality_metrics,
        )

    if mean_luma > 242.0 or std_luma < 4.5:
        return _invalid_response(
            status="poor_quality",
            crop_display=crop_display,
            detected_category="Blank or overexposed image",
            reason="The uploaded image appears blank, washed out, or lacks visible leaf detail.",
            guidance="Upload a clear close-up photo of a crop leaf with natural lighting.",
            quality_metrics=quality_metrics,
        )

    if blur_score < 28.0:
        return _invalid_response(
            status="poor_quality",
            crop_display=crop_display,
            detected_category="Blurry / out-of-focus image",
            reason="The uploaded photo is too blurry for reliable symptom screening.",
            guidance="Hold the camera steady, tap on the leaf to focus, and upload a sharper close-up photo.",
            quality_metrics=quality_metrics,
        )

    # 6. Plant Foliage vs Non-Plant Content Validation
    # Includes green AND yellow-green/chlorotic leaf tones so yellow/dry leaves are not falsely rejected
    h, s, v = _rgb_to_hsv_arrays(arr)
    exg = (2.0 * g) - r - b
    total_pixels = float(arr.shape[0] * arr.shape[1])

    green_mask = (h >= 62.0) & (h <= 165.0) & (s >= 0.14) & (v >= 0.12) & (exg > 8.0)
    green_pixels = int(np.count_nonzero(green_mask))
    green_ratio = green_pixels / total_pixels

    yellow_mask = (h >= 44.0) & (h < 62.0) & (s >= 0.25) & (v >= 0.22)
    yellow_pixels = int(np.count_nonzero(yellow_mask))
    yellow_ratio = yellow_pixels / total_pixels

    brown_mask = (h >= 8.0) & (h < 44.0) & (s >= 0.20) & (v >= 0.14) & (v <= 0.72) & (exg <= 8.0)
    brown_pixels = int(np.count_nonzero(brown_mask))

    skin_mask = (h >= 2.0) & (h <= 38.0) & (s >= 0.18) & (s <= 0.68) & (v >= 0.30) & (r > g) & (g > b)
    skin_ratio = int(np.count_nonzero(skin_mask)) / total_pixels

    achromatic_mask = s < 0.14
    achromatic_ratio = int(np.count_nonzero(achromatic_mask)) / total_pixels

    earth_mask = (h >= 12.0) & (h <= 42.0) & (s >= 0.15) & (s <= 0.65) & (v >= 0.15) & (v <= 0.65)
    earth_ratio = int(np.count_nonzero(earth_mask)) / total_pixels

    foliage_ratio = green_ratio + yellow_ratio
    quality_metrics["green_foliage_pct"] = round(green_ratio * 100, 1)

    # Reject non-plant images while allowing genuinely yellow/chlorotic/dry leaves
    has_foliage = (green_ratio >= 0.08) or (yellow_ratio >= 0.12 and skin_ratio < 0.10) or (
        green_ratio >= 0.04 and (foliage_ratio + (brown_pixels / total_pixels)) >= 0.20 and skin_ratio < 0.15
    )
    if not has_foliage:
        if skin_ratio > 0.18:
            detected_cat = "Portrait / human skin tones (not a plant leaf)"
        elif earth_ratio > 0.35:
            detected_cat = "Soil / earthy surface (not a plant leaf)"
        elif achromatic_ratio > 0.55:
            detected_cat = "Non-plant object / neutral background"
        else:
            detected_cat = "Non-plant subject (insufficient plant foliage)"

        return _invalid_response(
            status="invalid_image",
            crop_display=crop_display,
            detected_category=detected_cat,
            reason="This image does not appear to contain a crop leaf suitable for plant disease screening.",
            guidance="Please upload a clear close-up photo of a crop leaf. Do not upload photos of people, animals, soil, vehicles, or buildings.",
            quality_metrics=quality_metrics,
        )

    leaf_pixels = green_pixels + yellow_pixels + brown_pixels
    leaf_coverage = leaf_pixels / total_pixels
    quality_metrics["leaf_coverage_pct"] = round(leaf_coverage * 100, 1)

    if leaf_coverage < 0.18:
        return _invalid_response(
            status="poor_quality",
            crop_display=crop_display,
            detected_category="Distant or small leaf in frame",
            reason="The plant leaf is too small or distant in the photo for reliable screening.",
            guidance="Move the camera closer so a single leaf fills most of the frame.",
            quality_metrics=quality_metrics,
        )

    # 7. Objective Visual Leaf Screening (no fabricated disease classification)
    affected_pixels = brown_pixels + yellow_pixels
    affected_pct = round((affected_pixels / max(leaf_pixels, 1)) * 100.0, 1)
    brown_pct = round((brown_pixels / max(leaf_pixels, 1)) * 100.0, 1)
    yellow_pct = round((yellow_pixels / max(leaf_pixels, 1)) * 100.0, 1)

    # Clearly uniform healthy green leaf
    if affected_pct < 4.0 and green_pixels > leaf_pixels * 0.80:
        return {
            "valid": True,
            "status": "healthy",
            "crop": crop_display,
            "disease_name": "Healthy Leaf (No Visible Discoloration)",
            "disease_name_hindi": "निरोगी पान (कोणतेही डाग किंवा पिवळेपणा नाही)",
            "is_healthy": True,
            "confidence": None,
            "severity": "Healthy (0%)",
            "affected_area_pct": affected_pct,
            "pathogen_type": "None detected visually",
            "detected_category": "Healthy green plant leaf",
            "symptoms": "Leaf shows uniform green chlorophyll color with minimal brown spots or yellowing.",
            "causes": "No visible foliar discoloration detected in this photo.",
            "chemical_treatment": "No chemical spray needed. Avoid unnecessary fungicide use.",
            "organic_treatment": "Continue routine field monitoring and balanced nutrition.",
            "preventive_measures": "Maintain proper plant spacing, balanced NPK fertilization, and good drainage.",
            "next_steps": [
                "Inspect the undersides of leaves weekly for early pests.",
                "If other leaves on the plant look wilted or spotted, upload a photo of an affected leaf.",
            ],
            "quality_metrics": quality_metrics,
        }

    # Discoloration / stress detected — be honest that a trained disease classifier is not loaded
    if affected_pct > 35:
        severity_label = f"Severe discoloration ({affected_pct}%)"
    elif affected_pct > 15:
        severity_label = f"Moderate discoloration ({affected_pct}%)"
    else:
        severity_label = f"Mild discoloration ({affected_pct}%)"

    ref_note = REFERENCE_CONDITIONS.get(
        crop_clean,
        "Select your exact crop and consult a local agronomist to confirm the cause.",
    )

    return {
        "valid": True,
        "status": "diagnosis_unavailable",
        "crop": crop_display,
        "disease_name": "Leaf Discoloration Detected — Specific Disease Unconfirmed",
        "disease_name_hindi": "पानांवर डाग / पिवळेपणा आढळला (निश्चित रोग निदान उपलब्ध नाही)",
        "is_healthy": False,
        "confidence": None,
        "severity": severity_label,
        "affected_area_pct": affected_pct,
        "pathogen_type": "Unconfirmed (Visual screening only — no trained CNN model loaded)",
        "detected_category": "Stressed / discolored plant leaf",
        "symptoms": (
            f"Visual screening detected ~{affected_pct}% discolored leaf area "
            f"({brown_pct}% brown/necrotic tones, {yellow_pct}% yellow/chlorotic tones)."
        ),
        "causes": (
            f"Color screening alone cannot distinguish fungal blight, bacterial spot, viral infection, "
            f"or nutrient deficiency with sufficient confidence. {ref_note}"
        ),
        "chemical_treatment": (
            "Do not spray fungicides or pesticides based solely on color screening. "
            "Confirm the exact issue with your local Krishi Kendra or agricultural officer first."
        ),
        "organic_treatment": (
            "Remove severely dried/spotted lower leaves if spreading, avoid overhead watering, "
            "and check leaf undersides for insects."
        ),
        "preventive_measures": (
            "Ensure good field drainage, proper plant spacing for airflow, and balanced soil nutrition."
        ),
        "next_steps": [
            "Show this leaf (and 2-3 nearby affected plants) to your nearest Krishi Vigyan Kendra (KVK) or Krishi Kendra.",
            "Check the undersides of leaves for whiteflies, aphids, mites, or fungal powder.",
        ],
        "quality_metrics": quality_metrics,
    }
