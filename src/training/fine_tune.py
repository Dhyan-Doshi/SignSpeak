# -*- coding: utf-8 -*-
"""SignSpeak – Fine‑tuning pipeline for webcam‑collected data.

This script is **not** executed automatically on import. It is triggered via the
FastAPI `/fine_tune` endpoint (see ``backend/routers/fine_tune.py``). The script:

1. Loads the feedback metadata stored by ``backend/routers/feedback.py``.
2. Validates that every of the 29 canonical classes is present and that a minimum
   of ``MIN_SAMPLES_PER_CLASS`` examples exist for *both* training and validation.
3. Performs a **stratified split** (80 % train / 20 % validation).  If the
   metadata contains an explicit ``session_id`` field we would split by that
   identifier to avoid leakage; the current collection does not store such a
   field, so we fall back to a pure stratified split and document the limitation.
4. Builds ``tf.data`` pipelines using the existing ``src.data.image_pipeline``
   utilities (identical preprocessing to the original model).
5. Loads ``models/saved/best_model.keras`` as a frozen base checkpoint, copies its
   weights into a fresh model instance built via ``src.models.cnn_model``.
6. Trains the candidate model with a conservative learning‑rate (1e‑4), early
   stopping, LR reduction and checkpointing.  Model checkpoints are written under
   ``models/candidates/`` – the original checkpoint is never overwritten.
7. After training, evaluates **both** the original and the candidate on the same
   held‑out validation set and writes a detailed JSON report (including per‑class
   precision/recall/F1 and a confusion‑matrix PNG) to ``reports/``.

The script returns a dictionary with paths to the candidate model file and the
report; the FastAPI wrapper captures this information for the UI.
"""

import json
import uuid
import pathlib
import datetime
from typing import Tuple, List, Dict
import pandas as pd
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix
import matplotlib.pyplot as plt
import numpy as np

# ---------------------------------------------------------------------------
# Project‑root helpers – same pattern used throughout the repo.
# ---------------------------------------------------------------------------
PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[2]
FEEDBACK_ROOT = PROJECT_ROOT / "data" / "feedback"
IMAGES_DIR = FEEDBACK_ROOT / "images"
METADATA_FILE = FEEDBACK_ROOT / "metadata.jsonl"
MAPPING_PATH = PROJECT_ROOT / "reports" / "class_mapping.json"
CANDIDATE_ROOT = PROJECT_ROOT / "models" / "candidates"
REPORTS_ROOT = PROJECT_ROOT / "reports"

CANDIDATE_ROOT.mkdir(parents=True, exist_ok=True)
REPORTS_ROOT.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------------
# Load canonical class mapping – same file used by the feedback router.
# ---------------------------------------------------------------------------
with open(MAPPING_PATH, "r", encoding="utf-8") as f:
    mapping_data = json.load(f)
ID_TO_CLASS = {int(k): v for k, v in mapping_data["id_to_class"].items()}
CLASS_TO_ID = {v: k for k, v in ID_TO_CLASS.items()}
ALL_CLASSES = list(ID_TO_CLASS.values())

# ---------------------------------------------------------------------------
# Configuration constants – adjust here for experiments.
# ---------------------------------------------------------------------------
MIN_SAMPLES_PER_CLASS = 5  # hard minimum for both splits
TRAIN_RATIO = 0.8
MAX_EPOCHS = 30
BATCH_SIZE = 16
LEARNING_RATE = 1e-4

# ---------------------------------------------------------------------------
# Helper: read the JSONL metadata and build a DataFrame.
# ---------------------------------------------------------------------------
def _load_feedback_dataframe() -> pd.DataFrame:
    records: List[Dict] = []
    if METADATA_FILE.exists():
        with open(METADATA_FILE, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    records.append(json.loads(line))
                except json.JSONDecodeError:
                    continue
    if not records:
        raise ValueError("No feedback samples available.")
    df = pd.DataFrame(records)
    # Resolve absolute image path
    df["abs_path"] = df["relative_path"].apply(lambda p: IMAGES_DIR / p)
    # Validate existence
    df = df[df["abs_path"].apply(lambda p: pathlib.Path(p).exists())]
    # Map class label to integer id
    df["class_id"] = df["class_label"].apply(lambda lbl: CLASS_TO_ID.get(lbl, -1))
    if (df["class_id"] == -1).any():
        raise ValueError("Metadata contains unknown class labels.")
    return df

# ---------------------------------------------------------------------------
# Split function – tries to respect a session identifier if present.
# ---------------------------------------------------------------------------
def _split_dataset(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.DataFrame]:
    # The feedback router does not store a session id.  We fall back to a pure
    # stratified split while documenting the limitation.
    # If a ``session_id`` column ever appears, the code below will automatically
    # use it for GroupShuffleSplit to avoid leakage.
    if "session_id" in df.columns:
        from sklearn.model_selection import GroupShuffleSplit
        gss = GroupShuffleSplit(n_splits=1, train_size=TRAIN_RATIO, random_state=42)
        train_idx, val_idx = next(gss.split(df, groups=df["session_id"]))
    else:
        train_idx, val_idx = train_test_split(
            df.index,
            stratify=df["class_id"],
            test_size=1 - TRAIN_RATIO,
            random_state=42,
        )
    train_df = df.loc[train_idx].reset_index(drop=True)
    val_df = df.loc[val_idx].reset_index(drop=True)
    return train_df, val_df

# ---------------------------------------------------------------------------
# Verify per‑class counts after split.
# ---------------------------------------------------------------------------
def _verify_class_coverage(df: pd.DataFrame, which: str) -> None:
    counts = df["class_label"].value_counts().reindex(ALL_CLASSES, fill_value=0)
    insufficient = counts[counts < MIN_SAMPLES_PER_CLASS]
    if not insufficient.empty:
        raise ValueError(
            f"{which} split does not contain at least {MIN_SAMPLES_PER_CLASS} samples for "
            f"the following classes: {list(insufficient.index)}"
        )

# ---------------------------------------------------------------------------
# Build tf.data pipelines using the shared image pipeline utilities.
# ---------------------------------------------------------------------------
def _build_tf_dataset(df: pd.DataFrame, shuffle: bool) -> tf.data.Dataset:
    from src.data.image_pipeline import create_dataset
    return create_dataset(
        image_paths=df["abs_path"].tolist(),
        labels=df["class_id"].tolist(),
        batch_size=BATCH_SIZE,
        shuffle=shuffle,
        shuffle_buffer=1000,
        target_size=(128, 128),
        seed=42,
    )

# ---------------------------------------------------------------------------
# Load the original checkpoint and instantiate a fresh model.
# ---------------------------------------------------------------------------
def _load_base_model() -> tf.keras.Model:
    from src.models.cnn_model import build_model
    base_path = PROJECT_ROOT / "models" / "saved" / "best_model.keras"
    if not base_path.exists():
        raise FileNotFoundError(f"Base model not found at {base_path}")
    # Load weights only – we will create a new model instance with identical
    # architecture and then set the weights. This guarantees the candidate is saved
    # under a new file without overwriting the original.
    base = tf.keras.models.load_model(str(base_path))
    # Build a fresh architecture to which we can assign the same weights.
    model = build_model()
    model.set_weights(base.get_weights())
    return model

# ---------------------------------------------------------------------------
# Training routine – returns paths to artefacts.
# ---------------------------------------------------------------------------
def fine_tune(task_id: str) -> Dict[str, str]:
    # 1. Load and validate dataset
    df = _load_feedback_dataframe()
    # Ensure every class appears at least once before splitting
    missing = set(ALL_CLASSES) - set(df["class_label"].unique())
    if missing:
        raise ValueError(f"Feedback data missing classes: {missing}")
    train_df, val_df = _split_dataset(df)
    # Verify minimum per‑class coverage in both splits
    _verify_class_coverage(train_df, "Training")
    _verify_class_coverage(val_df, "Validation")

    # 2. Build tf.data objects
    train_ds = _build_tf_dataset(train_df, shuffle=True)
    val_ds = _build_tf_dataset(val_df, shuffle=False)

    # 3. Load model
    candidate_model = _load_base_model()
    from src.models.compile_model import compile_model
    compile_model(candidate_model, learning_rate=LEARNING_RATE)

    # 4. Prepare callbacks – checkpoint inside candidate root
    timestamp = datetime.datetime.utcnow().strftime("%Y%m%d_%H%M%S")
    candidate_path = CANDIDATE_ROOT / f"{timestamp}_candidate.keras"
    callbacks = [
        tf.keras.callbacks.EarlyStopping(patience=5, restore_best_weights=True, monitor="val_loss"),
        tf.keras.callbacks.ReduceLROnPlateau(patience=3, factor=0.5, monitor="val_loss"),
        tf.keras.callbacks.ModelCheckpoint(str(candidate_path), save_best_only=True, monitor="val_loss"),
    ]

    # 5. Train
    history = candidate_model.fit(
        train_ds,
        epochs=MAX_EPOCHS,
        validation_data=val_ds,
        callbacks=callbacks,
        verbose=2,
    )

    # 6. Evaluation – original vs candidate on the **same** validation set.
    original_model = tf.keras.models.load_model(str(PROJECT_ROOT / "models" / "saved" / "best_model.keras"))
    # Ensure both models have same compile settings for evaluate()
    compile_model(original_model, learning_rate=LEARNING_RATE)

    def _evaluate(model: tf.keras.Model) -> Tuple[float, float, np.ndarray]:
        loss, acc = model.evaluate(val_ds, verbose=0)
        # Gather predictions for per‑class metrics
        y_true = []
        y_pred = []
        for batch_x, batch_y in val_ds:
            preds = model.predict(batch_x, verbose=0)
            y_true.extend(batch_y.numpy())
            y_pred.extend(np.argmax(preds, axis=1))
        return loss, acc, np.array(y_true), np.array(y_pred)

    orig_loss, orig_acc, y_true, y_pred_orig = _evaluate(original_model)
    cand_loss, cand_acc, _, y_pred_cand = _evaluate(candidate_model)

    # 7. Per‑class metrics & confusion matrix for candidate (more interesting)
    report = classification_report(y_true, y_pred_cand, target_names=ALL_CLASSES, output_dict=True)
    conf_mat = confusion_matrix(y_true, y_pred_cand)
    # Plot confusion matrix
    fig, ax = plt.subplots(figsize=(10, 8))
    im = ax.imshow(conf_mat, interpolation="nearest", cmap=plt.cm.Blues)
    plt.colorbar(im, ax=ax)
    ax.set(
        xticks=np.arange(len(ALL_CLASSES)),
        yticks=np.arange(len(ALL_CLASSES)),
        xticklabels=ALL_CLASSES,
        yticklabels=ALL_CLASSES,
        ylabel='True label',
        xlabel='Predicted label',
        title='Candidate Model Confusion Matrix',
    )
    plt.setp(ax.get_xticklabels(), rotation=45, ha="right", rotation_mode="anchor")
    for i in range(conf_mat.shape[0]):
        for j in range(conf_mat.shape[1]):
            ax.text(j, i, conf_mat[i, j], ha="center", va="center", color="white" if conf_mat[i, j] > conf_mat.max() / 2 else "black")
    cm_path = REPORTS_ROOT / f"confusion_{timestamp}.png"
    fig.tight_layout()
    fig.savefig(cm_path)
    plt.close(fig)

    # 8. Assemble report JSON
    report_json = {
        "timestamp": timestamp,
        "train_samples": int(len(train_df)),
        "val_samples": int(len(val_df)),
        "original": {"loss": float(orig_loss), "accuracy": float(orig_acc)},
        "candidate": {"loss": float(cand_loss), "accuracy": float(cand_acc), "model_path": str(candidate_path)},
        "per_class_report": report,
        "confusion_matrix_path": str(cm_path),
    }
    report_path = REPORTS_ROOT / f"fine_tune_{timestamp}.json"
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report_json, f, indent=2)

    return {
        "candidate_model": str(candidate_path),
        "report": str(report_path),
    }

# ---------------------------------------------------------------------------
# Helper for the FastAPI background task – captures exceptions and writes a
# persistent status file.
# ---------------------------------------------------------------------------
def run_fine_tune_task(task_id: str) -> None:
    tasks_dir = PROJECT_ROOT / "backend" / "tasks" / "fine_tune"
    tasks_dir.mkdir(parents=True, exist_ok=True)
    status_path = tasks_dir / f"{task_id}.json"
    log_path = tasks_dir / f"{task_id}.log"
    # Initialise status
    status = {"status": "RUNNING", "started_at": datetime.datetime.utcnow().isoformat()}
    status_path.write_text(json.dumps(status), encoding="utf-8")
    try:
        result = fine_tune(task_id)
        status.update({"status": "SUCCESS", "finished_at": datetime.datetime.utcnow().isoformat(), "result": result})
    except Exception as exc:  # pragma: no cover – runtime errors are logged
        # Record error details
        err_msg = str(exc)
        status.update({"status": "FAILED", "finished_at": datetime.datetime.utcnow().isoformat(), "error": err_msg})
        log_path.write_text(err_msg, encoding="utf-8")
    finally:
        status_path.write_text(json.dumps(status, indent=2), encoding="utf-8")

if __name__ == "__main__":
    # Manual execution for debugging
    import sys
    tid = sys.argv[1] if len(sys.argv) > 1 else str(uuid.uuid4())
    run_fine_tune_task(tid)
