"""
Utility functions for image preprocessing used by the FastAPI inference service.
The implementation mirrors the training pipeline in `src/data/image_pipeline.py`.
"""
import tensorflow as tf
from typing import Tuple

# Expected input dimensions – keep in sync with model architecture
TARGET_SIZE: Tuple[int, int] = (128, 128)
NUM_CHANNELS: int = 3

def preprocess_image_bytes(image_bytes: bytes) -> tf.Tensor:
    """Decode a JPEG image, resize, normalize and add a batch dimension.

    Parameters
    ----------
    image_bytes: bytes
        Raw JPEG image bytes uploaded by the client.

    Returns
    -------
    tf.Tensor
        A tensor of shape ``(1, 128, 128, 3)`` and dtype ``float32`` ready for model
        inference.  The pixel values are scaled to ``[0.0, 1.0]``.
    """
    # Decode JPEG – force 3 colour channels (RGB)
    img = tf.io.decode_jpeg(image_bytes, channels=NUM_CHANNELS)
    # Resize to the exact target resolution
    img = tf.image.resize(img, TARGET_SIZE)
    # Convert to float32 and normalise to [0, 1]
    img = tf.cast(img, tf.float32) / 255.0
    # Clip just in case resizing introduced out‑of‑range values
    img = tf.clip_by_value(img, 0.0, 1.0)
    # Add the batch dimension expected by the model
    img = tf.expand_dims(img, axis=0)
    return img
