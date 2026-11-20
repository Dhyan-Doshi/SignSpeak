import os
import pathlib
import sys
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# Resolve project root (two levels up from this file)
PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Import the model loader (which will load the model at import time)
from backend.models.loader import get_model, model_loaded, NUM_CLASSES

app = FastAPI(title="SignSpeak Inference & Feedback API", version="0.2.0")

# CORS – allow local frontend origins
frontend_origin = os.getenv("SIGN_SPEAK_FRONTEND_ORIGIN", "http://localhost:3000")
allowed_origins = [frontend_origin, "http://localhost:3000", "http://127.0.0.1:3000"]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ensure feedback images directory exists and mount as static
feedback_images_dir = PROJECT_ROOT / "data" / "feedback" / "images"
feedback_images_dir.mkdir(parents=True, exist_ok=True)
app.mount("/feedback/images", StaticFiles(directory=str(feedback_images_dir)), name="feedback_images")

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "model_loaded": model_loaded,
        "num_classes": NUM_CLASSES,
    }

# Include routers
from backend.routers.predict import router as predict_router
app.include_router(predict_router)

from backend.routers.feedback import router as feedback_router
from backend.routers.fine_tune import router as fine_tune_router
app.include_router(feedback_router, prefix="/feedback", tags=["feedback"])
app.include_router(fine_tune_router, prefix="/fine_tune", tags=["fine_tune"])
