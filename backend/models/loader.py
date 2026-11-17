import tensorflow as tf
from pathlib import Path
import sys

# Resolve project root so we can import src modules if needed
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Model path (relative to project root)
MODEL_PATH = PROJECT_ROOT / "models" / "saved" / "best_model.keras"

# Global variables
model = None
model_loaded = False
NUM_CLASSES = 0

def load_model() -> tf.keras.Model:
    global model, model_loaded, NUM_CLASSES
    if model is None:
        # Load without recompilation as requested
        model = tf.keras.models.load_model(str(MODEL_PATH), compile=False)
        # Determine output dimension from model's last layer
        NUM_CLASSES = getattr(model.layers[-1], "units", None) or model.output_shape[-1]
        model_loaded = True
    return model

# Load at import time so the model is ready when FastAPI starts
load_model()

def get_model() -> tf.keras.Model:
    """Return the already‑loaded model (ensures it is loaded)."""
    return model
