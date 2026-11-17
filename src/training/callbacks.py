"""
SignSpeak — Phase 5.8: Training Callbacks Implementation

This module configures essential Keras callbacks for training the SignSpeak CNN:
1. EarlyStopping: Prevents overfitting by halting training when validation loss stops improving.
2. ModelCheckpoint: Automatically serializes and preserves the best-performing model weights on disk.
3. ReduceLROnPlateau: Dynamically decays learning rate when loss plateaus, enabling finer convergence.
"""

import os
from pathlib import Path
from typing import List, Union

# Suppress non-critical TensorFlow informational logs
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
from tensorflow.keras.callbacks import Callback, EarlyStopping, ModelCheckpoint, ReduceLROnPlateau

# Default file destination for saving the best model artifact

# ---------------------------------------------------------------------------
# Custom callback to log the learning rate each epoch
# ---------------------------------------------------------------------------
class LearningRateLogger(tf.keras.callbacks.Callback):
    """Callback that records the optimizer's learning rate at the end of each epoch.

    The learning rate value *before* any potential reduction by ``ReduceLROnPlateau``
    is added to the ``logs`` dictionary under the key ``"learning_rate"``. Keras
    automatically adds entries from ``logs`` to the ``History`` object, so the
    value ends up in ``history.history['learning_rate']`` and will be written to
    the CSV by ``save_history``.
    """

    def on_epoch_end(self, epoch, logs=None):
        logs = logs or {}
        # Prefer the canonical ``learning_rate`` attribute; fall back to ``lr`` for older TF.
        optimizer = self.model.optimizer
        if hasattr(optimizer, "learning_rate"):
            lr_value = tf.keras.backend.get_value(optimizer.learning_rate)
        elif hasattr(optimizer, "lr"):
            lr_value = tf.keras.backend.get_value(optimizer.lr)
        else:
            raise AttributeError("Optimizer has no learning_rate or lr attribute")
        logs["learning_rate"] = lr_value


DEFAULT_CHECKPOINT_PATH = Path("models/saved/best_model.keras")


def get_callbacks(
    checkpoint_path: Union[str, Path] = DEFAULT_CHECKPOINT_PATH,
    early_stopping_patience: int = 3,
    reduce_lr_patience: int = 2,
    reduce_lr_factor: float = 0.5,
    min_learning_rate: float = 0.00001,
    verbose: int = 1,
) -> List[Callback]:
    """
    Configures and returns a list of training callbacks for the SignSpeak CNN.

    Args:
        checkpoint_path: Filepath where the best model should be saved (default: models/saved/best_model.keras).
        early_stopping_patience: Epochs with no improvement before stopping (default: 3).
        reduce_lr_patience: Epochs with no improvement before reducing learning rate (default: 2).
        reduce_lr_factor: Multiplier applied to learning rate when plateau is detected (default: 0.5).
        min_learning_rate: Lower bound on learning rate decay (default: 0.00001).
        verbose: Verbosity mode (0=silent, 1=messages when callbacks trigger).

    Returns:
        List[tf.keras.callbacks.Callback]: [EarlyStopping, ModelCheckpoint, ReduceLROnPlateau]
    """
    # -------------------------------------------------------------------------
    # 0. Ensure Model Checkpoint Directory Exists
    # -------------------------------------------------------------------------
    checkpoint_file = Path(checkpoint_path)
    # Automatically create the parent directory (e.g. models/saved/) if not present
    checkpoint_file.parent.mkdir(parents=True, exist_ok=True)

    # -------------------------------------------------------------------------
    # 1. EarlyStopping Callback
    # -------------------------------------------------------------------------
    # Monitors validation loss ('val_loss').
    # If val_loss does not decrease for 3 consecutive epochs (patience=3),
    # training is halted early to avoid overtraining on the training partition.
    # restore_best_weights=True ensures the model retains the weights from the
    # epoch with the lowest val_loss, rather than the final (overfitted) epoch.
    early_stopping = EarlyStopping(
        monitor="val_loss",
        patience=early_stopping_patience,
        restore_best_weights=True,
        mode="min",
        verbose=verbose,
    )

    # -------------------------------------------------------------------------
    # 2. ModelCheckpoint Callback
    # -------------------------------------------------------------------------
    # Monitors validation loss ('val_loss') and saves the complete Keras model
    # (.keras archive format) whenever a new minimum val_loss is reached.
    # save_best_only=True ensures suboptimal subsequent epochs do not overwrite
    # the best artifact.
    model_checkpoint = ModelCheckpoint(
        filepath=str(checkpoint_file.as_posix()),
        monitor="val_loss",
        save_best_only=True,
        save_weights_only=False,  # Saves entire model (architecture + weights + optimizer state)
        mode="min",
        verbose=verbose,
    )

    # -------------------------------------------------------------------------
    # 3. ReduceLROnPlateau Callback
    # -------------------------------------------------------------------------
    # Monitors validation loss ('val_loss').
    # If val_loss does not decrease for 2 consecutive epochs (patience=2),
    # the learning rate is halved (factor=0.5), allowing smaller, more precise
    # gradient updates as the optimization nears a local minimum.
    # Decays down to a minimum threshold of min_lr=0.00001 (1e-5).
    reduce_lr = ReduceLROnPlateau(
        monitor="val_loss",
        factor=reduce_lr_factor,
        patience=reduce_lr_patience,
        min_lr=min_learning_rate,
        mode="min",
        verbose=verbose,
    )

    return [LearningRateLogger(), reduce_lr, model_checkpoint, early_stopping]


def verify_callbacks() -> None:
    """
    Verification routine:
    1. Invokes get_callbacks().
    2. Confirms exactly three callbacks are generated.
    3. Validates each callback's parameters against the requirements.
    4. Verifies that the destination directory is created.
    """
    print("=" * 70)
    print(" SIGNSPEAK — PHASE 5.8: TRAINING CALLBACKS VERIFICATION")
    print("=" * 70)

    # 1. Execute get_callbacks()
    callbacks = get_callbacks()

    # 2. Confirm exactly three callbacks
    print(f"[*] Total Callbacks Returned: {len(callbacks)}")
    assert len(callbacks) == 3, f"Expected 3 callbacks, received {len(callbacks)}"
    print("[✓] Exactly 3 callbacks returned.\n")

    cb_early_stop, cb_checkpoint, cb_reduce_lr = callbacks

    # -------------------------------------------------------------------------
    # 3. Inspect EarlyStopping Configuration
    # -------------------------------------------------------------------------
    print("--- Callback 1: EarlyStopping ---")
    print(f"  Type                 : {type(cb_early_stop).__name__}")
    print(f"  Monitor Metric       : {cb_early_stop.monitor}")
    print(f"  Patience (epochs)    : {cb_early_stop.patience}")
    print(f"  Restore Best Weights : {cb_early_stop.restore_best_weights}")
    print(f"  Optimization Mode    : {cb_early_stop.mode}")

    assert isinstance(cb_early_stop, EarlyStopping), "Callback 1 is not EarlyStopping"
    assert cb_early_stop.monitor == "val_loss", f"Unexpected monitor: {cb_early_stop.monitor}"
    assert cb_early_stop.patience == 3, f"Unexpected patience: {cb_early_stop.patience}"
    assert cb_early_stop.restore_best_weights is True, "restore_best_weights must be True"
    assert cb_early_stop.mode == "min", f"Unexpected mode: {cb_early_stop.mode}"
    print("  [✓] EarlyStopping configuration validated.")

    # -------------------------------------------------------------------------
    # 4. Inspect ModelCheckpoint Configuration
    # -------------------------------------------------------------------------
    print("\n--- Callback 2: ModelCheckpoint ---")
    print(f"  Type                 : {type(cb_checkpoint).__name__}")
    print(f"  Target Filepath      : {cb_checkpoint.filepath}")
    print(f"  Monitor Metric       : {cb_checkpoint.monitor}")
    print(f"  Save Best Only       : {cb_checkpoint.save_best_only}")
    print(f"  Save Weights Only    : {cb_checkpoint.save_weights_only} (Complete Model: {not cb_checkpoint.save_weights_only})")
    print(f"  Optimization Mode    : {cb_checkpoint.mode}")

    assert isinstance(cb_checkpoint, ModelCheckpoint), "Callback 2 is not ModelCheckpoint"
    assert "models/saved/best_model.keras" in cb_checkpoint.filepath.replace("\\", "/"), f"Unexpected path: {cb_checkpoint.filepath}"
    assert cb_checkpoint.monitor == "val_loss", f"Unexpected monitor: {cb_checkpoint.monitor}"
    assert cb_checkpoint.save_best_only is True, "save_best_only must be True"
    assert cb_checkpoint.save_weights_only is False, "Must save complete model, not weights only"
    assert cb_checkpoint.mode == "min", f"Unexpected mode: {cb_checkpoint.mode}"
    print("  [✓] ModelCheckpoint configuration validated.")

    # -------------------------------------------------------------------------
    # 5. Inspect ReduceLROnPlateau Configuration
    # -------------------------------------------------------------------------
    print("\n--- Callback 3: ReduceLROnPlateau ---")
    print(f"  Type                 : {type(cb_reduce_lr).__name__}")
    print(f"  Monitor Metric       : {cb_reduce_lr.monitor}")
    print(f"  Decay Factor         : {cb_reduce_lr.factor}")
    print(f"  Patience (epochs)    : {cb_reduce_lr.patience}")
    print(f"  Min Learning Rate    : {cb_reduce_lr.min_lr:.5f}")
    print(f"  Optimization Mode    : {cb_reduce_lr.mode}")

    assert isinstance(cb_reduce_lr, ReduceLROnPlateau), "Callback 3 is not ReduceLROnPlateau"
    assert cb_reduce_lr.monitor == "val_loss", f"Unexpected monitor: {cb_reduce_lr.monitor}"
    assert cb_reduce_lr.factor == 0.5, f"Unexpected factor: {cb_reduce_lr.factor}"
    assert cb_reduce_lr.patience == 2, f"Unexpected patience: {cb_reduce_lr.patience}"
    assert abs(cb_reduce_lr.min_lr - 0.00001) < 1e-7, f"Unexpected min_lr: {cb_reduce_lr.min_lr}"
    assert cb_reduce_lr.mode == "min", f"Unexpected mode: {cb_reduce_lr.mode}"
    print("  [✓] ReduceLROnPlateau configuration validated.")

    # -------------------------------------------------------------------------
    # 6. Verify Checkpoint Directory Exists
    # -------------------------------------------------------------------------
    checkpoint_dir = Path("models/saved")
    print(f"\n[*] Checkpoint directory exists: {checkpoint_dir.exists()} ({checkpoint_dir.resolve()})")
    assert checkpoint_dir.exists() and checkpoint_dir.is_dir(), "Checkpoint directory was not created!"
    print("  [✓] Directory creation verified.")

    print("\n" + "=" * 70)
    print(" ALL CALLBACK VERIFICATION CHECKS PASSED [SUCCESS]")
    print("=" * 70)
    print("[*] NOTE: No model training was executed.")


if __name__ == "__main__":
    verify_callbacks()
