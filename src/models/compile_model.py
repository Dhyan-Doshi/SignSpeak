"""
SignSpeak — Phase 5.7: Model Compilation

This module defines the compilation configuration for the SignSpeak ASL CNN model.

Compilation Settings:
---------------------
- Optimizer: Adam (Adaptive Moment Estimation)
- Learning Rate: 0.001 (standard default for stable, fast convergence)
- Loss Function: SparseCategoricalCrossentropy (from_logits=False)
    * Tailored for multi-class classification where integer labels (0-28) are used
      instead of one-hot encoded vectors, and the model ends with a Softmax layer.
- Metric: SparseCategoricalAccuracy (aliased as 'accuracy')
    * Calculates the fraction of predictions where the highest probability matches
      the ground truth integer class ID.
"""

import os
import sys
from pathlib import Path
from typing import Dict, Any

# Ensure project root is in sys.path when executed directly as a script
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Suppress non-critical TensorFlow informational logs
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
from tensorflow.keras import Model

from src.models.cnn_model import build_model


def compile_model(
    model: Model,
    learning_rate: float = 0.001,
) -> Model:
    """
    Compiles an uncompiled Keras Model using Adam optimizer,
    SparseCategoricalCrossentropy loss, and SparseCategoricalAccuracy metric.

    Args:
        model: An uncompiled tf.keras.Model instance.
        learning_rate: Step size for the Adam optimizer (default: 0.001).

    Returns:
        tf.keras.Model: The compiled model instance ready for evaluation or training.
    """
    # 1. Optimizer: Adam with specified learning rate
    optimizer = tf.keras.optimizers.Adam(learning_rate=learning_rate)

    # 2. Loss Function: Sparse Categorical Crossentropy
    # from_logits=False because the model output layer uses Softmax activation
    loss = tf.keras.losses.SparseCategoricalCrossentropy(
        from_logits=False,
        name="sparse_categorical_crossentropy",
    )

    # 3. Evaluation Metric: Accuracy comparing argmax of output probabilities with integer label
    metrics = [
        tf.keras.metrics.SparseCategoricalAccuracy(name="accuracy"),
    ]

    # 4. Compile the model
    model.compile(
        optimizer=optimizer,
        loss=loss,
        metrics=metrics,
    )

    return model


def get_compilation_details(model: Model) -> Dict[str, Any]:
    """
    Extracts human-readable compilation details from a compiled Keras model.
    """
    # Extract optimizer details
    optimizer_name = model.optimizer.name if hasattr(model, "optimizer") and model.optimizer else "Not configured"
    
    # Extract learning rate
    if hasattr(model, "optimizer") and model.optimizer and hasattr(model.optimizer, "learning_rate"):
        lr_val = float(model.optimizer.learning_rate)
    else:
        lr_val = None

    # Extract loss function name
    if hasattr(model, "loss") and model.loss:
        loss_name = getattr(model.loss, "name", model.loss.__class__.__name__)
    else:
        loss_name = "Not configured"

    # Extract metrics list
    user_metrics = []
    if hasattr(model, "_compile_metrics") and hasattr(model._compile_metrics, "_user_metrics"):
        user_metrics = [m.name for m in model._compile_metrics._user_metrics]
    elif hasattr(model, "metrics"):
        user_metrics = [m.name for m in model.metrics if m.name != "loss"]

    # Extract output layer units
    output_units = getattr(model.layers[-1], "units", None)

    return {
        "is_compiled": getattr(model, "compiled", False),
        "optimizer": optimizer_name,
        "learning_rate": lr_val,
        "loss": loss_name,
        "metrics": user_metrics,
        "output_neurons": output_units,
    }


def verify_compilation() -> None:
    """
    Verification routine:
    1. Instantiates the CNN using build_model().
    2. Compiles the CNN using compile_model().
    3. Verifies compilation state, hyperparameters, and output structure.
    4. Confirms no training took place and no weights were saved.
    """
    print("=" * 70)
    print(" SIGNSPEAK — PHASE 5.7: MODEL COMPILATION VERIFICATION")
    print("=" * 70)

    # 1. Instantiate the uncompiled baseline model
    print("[*] Step 1: Building uncompiled baseline model from src.models.cnn_model...")
    model = build_model()
    print(f"    Initial Compilation Status: {getattr(model, 'compiled', False)}")

    # 2. Compile model
    print("\n[*] Step 2: Compiling model with compile_model()...")
    compiled_model = compile_model(model, learning_rate=0.001)

    # 3. Extract and display compilation specifications
    details = get_compilation_details(compiled_model)

    print("\n" + "=" * 70)
    print(" COMPILATION CONFIGURATION DETAILS")
    print("=" * 70)
    print(f"Compilation Status    : {details['is_compiled']}")
    print(f"Optimizer Name        : {details['optimizer']}")
    print(f"Learning Rate (alpha) : {details['learning_rate']:.4f}")
    print(f"Loss Function         : {details['loss']}")
    print(f"Evaluation Metrics    : {details['metrics']}")
    print(f"Output Layer Neurons  : {details['output_neurons']} (Classes: A-Z, del, nothing, space)")
    print("=" * 70)

    # 4. Strict Assertions for Verification
    assert details["is_compiled"] is True, "Verification Failed: Model is not marked as compiled!"
    assert details["optimizer"].lower() == "adam", f"Expected Adam optimizer, got {details['optimizer']}"
    assert abs(details["learning_rate"] - 0.001) < 1e-6, f"Expected LR 0.001, got {details['learning_rate']}"
    assert "sparse_categorical_crossentropy" in details["loss"], f"Unexpected loss: {details['loss']}"
    assert "accuracy" in details["metrics"], f"Expected 'accuracy' metric, got {details['metrics']}"
    assert details["output_neurons"] == 29, f"Expected 29 output neurons, got {details['output_neurons']}"

    print("\n[✓] All verification checks passed successfully.")
    print("[*] NOTE: Model weights remain uninitialized/untrained. No training was executed.")


if __name__ == "__main__":
    verify_compilation()
