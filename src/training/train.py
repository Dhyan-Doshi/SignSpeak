# """
# SignSpeak — Phase 6.2: CNN Training Pipeline Implementation
#
# This script provides a reusable end‑to‑end training pipeline for the SignSpeak
# convolutional neural network. It **does not** start training automatically –
# training is performed only when the script is executed as a program (i.e.
# ``python -m src.training.train`` or ``python src/training/train.py``).
#
# The pipeline re‑uses existing, well‑tested components:
#   * ``src.data.image_pipeline`` – tf.data loading & preprocessing
#   * ``src.models.cnn_model``      – model architecture
#   * ``src.models.compile_model``   – compilation (optimizer, loss, metrics)
#   * ``src.training.callbacks``    – EarlyStopping, ModelCheckpoint,
#                                    ReduceLROnPlateau
#
# All paths are resolved relative to the project root, allowing the script to be
# executed from any working directory.  The script also provides a ``verify()``
# helper that imports the pipeline, constructs the datasets and model, and prints
# a short status report – useful for a quick sanity‑check before launching a
# long training run.
# """

import sys
from pathlib import Path
import time
import pandas as pd
import tensorflow as tf

# ---------------------------------------------------------------------------
# Ensure the project root (three levels up from this file) is on ``sys.path``
# so that ``import src.*`` works whether the script is run via ``python`` or
# ``python -m``.
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# ---------------------------------------------------------------------------
# Import the reusable components.
# ---------------------------------------------------------------------------
from src.data.image_pipeline import (
    get_dataset_from_csv,
    TARGET_IMAGE_SIZE,
)
from src.models.cnn_model import build_model
from src.models.compile_model import compile_model
from src.training.callbacks import get_callbacks

# ---------------------------------------------------------------------------
# Configuration constants – adjust here for experiments.
# ---------------------------------------------------------------------------
BATCH_SIZE = 16
MAX_EPOCHS = 15
TRAIN_CSV = Path("data/processed/train.csv")
VAL_CSV = Path("data/processed/validation.csv")
REPORTS_DIR = Path("reports")
HISTORY_CSV = REPORTS_DIR / "training_history.csv"

def load_datasets(
    batch_size: int = BATCH_SIZE,
) -> tuple[tf.data.Dataset, tf.data.Dataset, pd.DataFrame, pd.DataFrame]:
    """Load the full training and validation datasets.

    Returns
    -------
    train_ds, val_ds, train_df, val_df
        The TensorFlow ``Dataset`` objects and the underlying pandas DataFrames.
    """
    train_ds, train_df = get_dataset_from_csv(
        csv_path=TRAIN_CSV,
        batch_size=batch_size,
        shuffle=True,  # shuffle only training set
        shuffle_buffer=1000,
        target_size=TARGET_IMAGE_SIZE,
        seed=42,
    )
    val_ds, val_df = get_dataset_from_csv(
        csv_path=VAL_CSV,
        batch_size=batch_size,
        shuffle=False,
        shuffle_buffer=1000,
        target_size=TARGET_IMAGE_SIZE,
        seed=42,
    )
    return train_ds, val_ds, train_df, val_df


def build_and_compile() -> tf.keras.Model:
    """Create the CNN model and compile it using the shared helper.

    Returns
    -------
    model : tf.keras.Model
        Ready for ``model.fit``.
    """
    model = build_model()
    compile_model(model)
    return model


def prepare_callbacks() -> list[tf.keras.callbacks.Callback]:
    """Return the three training callbacks defined in ``src.training.callbacks``.
    """
    return get_callbacks()


def save_history(history: tf.keras.callbacks.History, csv_path: Path = HISTORY_CSV) -> None:
    """Persist ``model.fit`` history to a CSV for later analysis.

    The CSV contains the epoch number and all metrics recorded per epoch.
    """
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    hist_df = pd.DataFrame(history.history)
    hist_df.insert(0, "epoch", range(1, len(hist_df) + 1))
    hist_df.to_csv(csv_path, index=False)


def train():
    """Execute the full training pipeline.

    This function is deliberately *not* called on import – it runs only when the
    module is executed as a script.  It prints a concise report of the training
    run, including timing and the best validation loss.
    """
    # Load data
    train_ds, val_ds, train_df, val_df = load_datasets()
    print("\n=== Dataset Summary ===")
    print(f"Training samples : {len(train_df)}")
    print(f"Validation samples: {len(val_df)}")
    print(f"Batch size        : {BATCH_SIZE}")
    steps_per_epoch = (len(train_df) + BATCH_SIZE - 1) // BATCH_SIZE
    validation_steps = (len(val_df) + BATCH_SIZE - 1) // BATCH_SIZE
    print(f"Steps per epoch   : {steps_per_epoch}")
    print(f"Validation steps  : {validation_steps}\n")

    # Model
    model = build_and_compile()
    print("Model summary:")
    model.summary()

    # Callbacks
    callbacks = prepare_callbacks()
    print(f"Using {len(callbacks)} callbacks: {[type(cb).__name__ for cb in callbacks]}")

    # Training
    start = time.perf_counter()
    history = model.fit(
        train_ds,
        epochs=MAX_EPOCHS,
        validation_data=val_ds,
        callbacks=callbacks,
        verbose=2,
    )
    duration = time.perf_counter() - start
    print(f"\nTraining completed in {duration:.2f} seconds.")

    # Save history CSV
    save_history(history)

    # Final report
    final_train_loss = history.history["loss"][-1]
    final_train_acc = history.history.get("accuracy", history.history.get("acc", []))[-1]
    final_val_loss = history.history["val_loss"][-1]
    final_val_acc = history.history.get("val_accuracy", history.history.get("val_acc", []))[-1]
    best_val_loss = min(history.history["val_loss"])
    best_epoch = history.history["val_loss"].index(best_val_loss) + 1
    print("\n=== Final Metrics ===")
    print(f"Final train loss   : {final_train_loss:.4f}")
    print(f"Final train acc    : {final_train_acc:.4f}")
    print(f"Final val loss     : {final_val_loss:.4f}")
    print(f"Final val acc      : {final_val_acc:.4f}")
    print(f"Best val loss      : {best_val_loss:.4f} (epoch {best_epoch})")


def verify():
    """Quick sanity‑check – import the pipeline, build model, and instantiate datasets.
    No training is performed.  This is useful for CI or before a long run.
    """
    try:
        train_ds, val_ds, train_df, val_df = load_datasets()
        print("✅ Datasets loaded successfully.")
        print(f"  Train samples: {len(train_df)}  Validation samples: {len(val_df)}")
        model = build_and_compile()
        print("✅ Model built and compiled.")
        callbacks = prepare_callbacks()
        print(f"✅ Retrieved {len(callbacks)} callbacks: {[type(c).__name__ for c in callbacks]}")
    except Exception as exc:
        print("❌ Verification failed:", exc)
        raise


if __name__ == "__main__":
    # When the script is executed directly, run the full training.
    train()
