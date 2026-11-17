from fastapi import APIRouter, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from typing import List, Dict
import numpy as np
import tensorflow as tf
from pathlib import Path
import json

# Import the shared model loader
from backend.models.loader import get_model
from backend.utils.preprocessing import preprocess_image_bytes

# Load class mapping once
mapping_path = Path(__file__).resolve().parents[2] / "reports" / "class_mapping.json"
with open(mapping_path, "r", encoding="utf-8") as f:
    class_map = json.load(f)
ID_TO_CLASS = {int(k): v for k, v in class_map["id_to_class"].items()}

router = APIRouter()

@router.post("/predict")
async def predict(image: UploadFile = File(...)):
    # ---- Validation ----
    if not image.filename.lower().endswith('.jpg') and not image.filename.lower().endswith('.jpeg'):
        raise HTTPException(status_code=400, detail="Only JPEG images are supported.")
    content = await image.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file upload.")
    try:
        img_tensor = preprocess_image_bytes(content)  # (1, 128, 128, 3)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image data: {e}")

    # ---- Inference ----
    model = get_model()
    probs = model.predict(img_tensor, verbose=0)[0]  # shape (29,)
    # Top prediction
    top_idx = int(np.argmax(probs))
    confidence = float(probs[top_idx])
    label = ID_TO_CLASS.get(top_idx, "unknown")

    # Top‑3 predictions
    top3_idx = probs.argsort()[-3:][::-1]
    top3 = []
    for idx in top3_idx:
        top3.append({"class_id": int(idx), "label": ID_TO_CLASS.get(int(idx), "unknown"), "confidence": float(probs[int(idx)])})

    return JSONResponse(content={
        "class_id": top_idx,
        "label": label,
        "confidence": round(confidence, 4),
        "top3": top3,
    })
