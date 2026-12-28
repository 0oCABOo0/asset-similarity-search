"""CLIP-эмбеддинги и дополнительные визуальные признаки для поиска ассетов."""

from __future__ import annotations

from threading import Lock
from typing import Any

import numpy as np
from PIL import Image, ImageFilter, ImageOps

MODEL_ID = "hf-hub:laion/CLIP-ViT-B-32-laion2B-s34B-b79K"
MODEL_LABEL = "OpenCLIP ViT-B/32 (LAION-2B)"

_style_prompts = [
    "pixel art video game sprite, crisp pixels, limited color palette",
    "hand painted fantasy game asset illustration, brush strokes",
    "low poly 3D video game asset, faceted geometry",
    "fantasy concept art illustration, cinematic digital painting",
    "photorealistic PBR material texture, scanned surface",
    "flat vector game icon, clean geometric shapes",
]
_style_labels = [
    "Pixel Art",
    "Hand-painted",
    "Low Poly",
    "Concept Art",
    "Photorealistic Texture",
    "Vector Art",
]

_model_lock = Lock()
_model: Any = None
_preprocess: Any = None
_device: str | None = None
_style_text_features: Any = None


def get_model():
    """Загружает модель при первом импорте или запуске визуального поиска."""
    global _model, _preprocess, _device, _style_text_features

    if _model is not None:
        return _model, _preprocess, _device, _style_text_features

    with _model_lock:
        if _model is not None:
            return _model, _preprocess, _device, _style_text_features

        import open_clip
        import torch

        _device = "cuda" if torch.cuda.is_available() else "cpu"
        model, _, preprocess = open_clip.create_model_and_transforms(MODEL_ID, device=_device)
        model.eval()
        tokenizer = open_clip.get_tokenizer(MODEL_ID)
        tokens = tokenizer(_style_prompts).to(_device)

        with torch.inference_mode():
            text_features = model.encode_text(tokens)
            text_features = text_features / text_features.norm(dim=-1, keepdim=True)

        _model = model
        _preprocess = preprocess
        _style_text_features = text_features

        print(f"Загружена модель: {MODEL_LABEL} ({_device})")
        return _model, _preprocess, _device, _style_text_features


def palette_features(image: Image.Image) -> list[float]:
    """Возвращает нормированную гистограмму HSV и контуров для сравнения изображений."""
    image = ImageOps.exif_transpose(image).convert("RGB")
    image.thumbnail((192, 192))

    hsv = image.convert("HSV")
    values: list[float] = []
    for channel in hsv.split():
        histogram = channel.histogram()
        for bin_index in range(16):
            start = bin_index * 16
            values.append(float(sum(histogram[start : start + 16])))

    edges = image.convert("L").filter(ImageFilter.FIND_EDGES)
    histogram = edges.histogram()
    for bin_index in range(16):
        start = bin_index * 16
        values.append(float(sum(histogram[start : start + 16])))

    vector = np.asarray(values, dtype=np.float32)
    norm = float(np.linalg.norm(vector))
    if norm:
        vector /= norm
    return vector.tolist()


def encode_images(
    images: list[Image.Image], batch_size: int = 24
) -> list[dict[str, list[float] | list[str]]]:
    """Рассчитывает CLIP-эмбеддинги и дополнительные признаки для набора изображений."""
    import torch

    model, preprocess, device, style_text_features = get_model()
    output: list[dict[str, list[float] | list[str]]] = []

    for start in range(0, len(images), batch_size):
        batch_images = images[start : start + batch_size]
        tensors = torch.stack([preprocess(ImageOps.exif_transpose(img).convert("RGB")) for img in batch_images])
        tensors = tensors.to(device)

        with torch.inference_mode():
            image_features = model.encode_image(tensors)
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
            style_scores = image_features @ style_text_features.T

        for index, image in enumerate(batch_images):
            style_index = int(style_scores[index].argmax().item())
            output.append(
                {
                    "clip": image_features[index].detach().cpu().float().tolist(),
                    "style": palette_features(image),
                    "style_label": [_style_labels[style_index]],
                }
            )

    return output


def encode_image(image: Image.Image) -> dict[str, list[float] | list[str]]:
    """Рассчитывает эмбеддинг для загруженного изображения-референса."""
    return encode_images([image])[0]


def compare_embeddings(query: dict, candidate: dict) -> tuple[float, float, float]:
    """Возвращает общую, семантическую и палитровую оценки сходства в процентах."""
    query_clip = np.asarray(query.get("clip", []), dtype=np.float32)
    candidate_clip = np.asarray(candidate.get("clip", []), dtype=np.float32)
    query_style = np.asarray(query.get("style", []), dtype=np.float32)
    candidate_style = np.asarray(candidate.get("style", []), dtype=np.float32)

    if not query_clip.size or query_clip.shape != candidate_clip.shape:
        return 0.0, 0.0, 0.0

    semantic = float(np.dot(query_clip, candidate_clip))
    palette = 0.0
    if query_style.size and query_style.shape == candidate_style.shape:
        palette = float(np.dot(query_style, candidate_style))

    semantic_score = max(0.0, min(1.0, semantic))
    palette_score = max(0.0, min(1.0, palette))
    total = semantic_score * 0.75 + palette_score * 0.25
    return round(total * 100, 1), round(semantic_score * 100, 1), round(palette_score * 100, 1)
