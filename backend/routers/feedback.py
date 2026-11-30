import os
import json
import uuid
import pathlib
from datetime import datetime
from typing import Optional, List, Dict
from fastapi import APIRouter, File, UploadFile, Form, HTTPException, Query
from fastapi.responses import JSONResponse
from PIL import Image
import io

PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[2]
MAPPING_PATH = PROJECT_ROOT / "reports" / "class_mapping.json"
FEEDBACK_ROOT = PROJECT_ROOT / "data" / "feedback"
IMAGES_DIR = FEEDBACK_ROOT / "images"
METADATA_FILE = FEEDBACK_ROOT / "metadata.jsonl"

# Ensure directories exist
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

# Load canonical 29 classes
with open(MAPPING_PATH, "r", encoding="utf-8") as f:
    _mapping_data = json.load(f)
ALL_CLASSES: List[str] = [
    _mapping_data["id_to_class"][str(i)]
    for i in range(len(_mapping_data["id_to_class"]))
]
VALID_CLASSES_SET = set(ALL_CLASSES)

router = APIRouter()

def _read_all_metadata() -> List[Dict]:
    if not METADATA_FILE.exists():
        return []
    records = []
    with open(METADATA_FILE, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    records.append(json.loads(line))
                except Exception:
                    pass
    return records

def _write_all_metadata(records: List[Dict]):
    with open(METADATA_FILE, "w", encoding="utf-8") as f:
        for r in records:
            f.write(json.dumps(r) + "\n")

@router.get("/classes")
def get_classes():
    """Return the official 29 ASL classes in canonical order."""
    return {"classes": ALL_CLASSES, "num_classes": len(ALL_CLASSES)}

@router.get("/stats")
def get_feedback_stats():
    """Return collection counts, class breakdown, and confirmed vs corrected stats."""
    records = _read_all_metadata()
    total = len(records)
    confirmed = sum(1 for r in records if r.get("source") == "confirmed")
    corrected = sum(1 for r in records if r.get("source") == "corrected")

    # Initialise all 29 classes with 0
    class_counts = {c: 0 for c in ALL_CLASSES}
    for r in records:
        lbl = r.get("class_label")
        if lbl in class_counts:
            class_counts[lbl] += 1
        elif lbl:
            class_counts[lbl] = 1

    return {
        "total_samples": total,
        "confirmed_count": confirmed,
        "corrected_count": corrected,
        "class_counts": class_counts,
        "classes": ALL_CLASSES,
        "storage_path": str(FEEDBACK_ROOT),
    }

@router.get("/samples")
def list_samples(
    limit: int = Query(50, ge=1, le=200),
    class_label: Optional[str] = Query(None),
):
    """Return recent collected samples with metadata."""
    records = _read_all_metadata()
    if class_label:
        records = [r for r in records if r.get("class_label") == class_label]

    # Reverse chronological order
    records = records[::-1][:limit]

    # Attach public image URL
    for r in records:
        rel = r.get("relative_path", "")
        # Forward slashes for URL
        url_path = rel.replace("\\", "/")
        r["image_url"] = f"http://127.0.0.1:8000/feedback/images/{url_path}"

    return {"samples": records, "count": len(records)}

@router.post("/save")
async def save_sample(
    image: UploadFile = File(...),
    class_label: str = Form(...),
    predicted_label: str = Form(""),
    confidence: float = Form(0.0),
    source: str = Form("confirmed"),  # 'confirmed' | 'corrected'
    session_id: Optional[str] = Form(None),
):
    """Save a confirmed or corrected 128x128 ROI sample with persistent metadata."""
    if class_label not in VALID_CLASSES_SET:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid class label '{class_label}'. Must be one of {ALL_CLASSES}",
        )

    if source not in ("confirmed", "corrected"):
        source = "confirmed"

    content = await image.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty image data.")

    # Validate and normalize image to 128x128 RGB
    try:
        pil_img = Image.open(io.BytesIO(content)).convert("RGB")
        if pil_img.size != (128, 128):
            pil_img = pil_img.resize((128, 128), Image.Resampling.BILINEAR)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Cannot decode image: {e}")

    # Prepare storage directory for class
    target_dir = IMAGES_DIR / class_label
    target_dir.mkdir(parents=True, exist_ok=True)

    # Unique sample ID and filename
    sample_id = f"{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:6]}"
    filename = f"{sample_id}.jpg"
    target_file = target_dir / filename

    # Save as high-quality 128x128 JPEG
    pil_img.save(str(target_file), format="JPEG", quality=95)

    relative_path = f"{class_label}/{filename}"
    record = {
        "id": sample_id,
        "relative_path": relative_path,
        "class_label": class_label,
        "predicted_label": predicted_label,
        "confidence": round(float(confidence), 4),
        "source": source,
        "timestamp": datetime.utcnow().isoformat(),
        "width": 128,
        "height": 128,
    }

    # Append to JSONL metadata
    with open(METADATA_FILE, "a", encoding="utf-8") as f:
        f.write(json.dumps(record) + "\n")

    return {
        "status": "success",
        "sample": {
            **record,
            "image_url": f"http://127.0.0.1:8000/feedback/images/{class_label}/{filename}",
        },
    }

@router.delete("/samples/{sample_id}")
def delete_sample(sample_id: str):
    """Delete a collected sample by ID."""
    records = _read_all_metadata()
    target_record = None
    remaining = []

    for r in records:
        if r.get("id") == sample_id:
            target_record = r
        else:
            remaining.append(r)

    if not target_record:
        raise HTTPException(status_code=404, detail="Sample not found.")

    # Remove physical file if exists
    rel_path = target_record.get("relative_path")
    if rel_path:
        file_path = IMAGES_DIR / rel_path
        if file_path.exists():
            try:
                file_path.unlink()
            except Exception:
                pass

    _write_all_metadata(remaining)
    return {"status": "deleted", "id": sample_id}
