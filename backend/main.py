import os
import pathlib
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Resolve project root (two levels up from this file)
PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[2]
# Ensure project root is on sys.path for imports from src
import sys
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Import the model loader (which will load the model at import time)
from backend.models.loader import get_model, model_loaded, NUM_CLASSES

app = FastAPI(title="SignSpeak Inference API", version="0.1.0")

# CORS – allow origin from environment variable or default to localhost for dev
frontend_origin = os.getenv("SIGN_SPEAK_FRONTEND_ORIGIN", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {
        "status": "ok",
        "model_loaded": model_loaded,
        "num_classes": NUM_CLASSES,
    }

# Include the predict router
from backend.routers.predict import router as predict_router
app.include_router(predict_router)
