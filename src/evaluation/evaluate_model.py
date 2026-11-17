# """
# SignSpeak — Phase 7: Independent Test‑Set Evaluation
#
# This script evaluates the *saved* best CNN model on the untouched test split.
# It re‑uses the existing tf.data pipeline from ``src.data.image_pipeline`` so
# that preprocessing (128×128 RGB, [0, 1] normalization) stays identical to the
# training/validation pipelines.
#
# Outputs (saved under ``reports/``):
#   * ``test_evaluation_summary.json`` – loss & accuracy
#   * ``classification_report.csv``      – precision/recall/F1/support per class
#   * ``confusion_matrix.csv``          – raw integer matrix
#   * ``confusion_matrix.png``          – heat‑map visualization
#
# The script can be executed directly:
#   ``python -m src.evaluation.evaluate_model``
# or ``python src/evaluation/evaluate_model.py``.
# """

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.metrics import classification_report, confusion_matrix
import matplotlib.pyplot as plt
import seaborn as sns

# ---------------------------------------------------------------------------
# Ensure the project root is importable (when the script is run directly)
# ---------------------------------------------------------------------------
PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# ---------------------------------------------------------------------------
# Imports from the existing codebase
# ---------------------------------------------------------------------------



from src.models.compile_model import compile_model
from src.data.image_pipeline import get_dataset_from_csv, TARGET_IMAGE_SIZE

# ---------------------------------------------------------------------------
# Paths & constants
# ---------------------------------------------------------------------------
MODEL_PATH = Path("models/saved/best_model.keras")
TEST_CSV = Path("data/processed/test.csv")
REPORTS_DIR = Path("reports")
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

BATCH_SIZE = 16

# ---------------------------------------------------------------------------
# Helper: load class‑mapping (id -> human readable name)
# ---------------------------------------------------------------------------
with open(Path("reports/class_mapping.json"), "r", encoding="utf-8") as f:
    class_map = json.load(f)
ID_TO_CLASS = {int(k): v for k, v in class_map["id_to_class"].items()}
# Ensure ordering 0..28
LABELS = list(range(len(ID_TO_CLASS)))
TARGET_NAMES = [ID_TO_CLASS[i] for i in LABELS]

def load_test_dataset():
    """Return a ``tf.data.Dataset`` for the test split and its accompanying pandas DataFrame.

    The dataset is *not* shuffled and uses the same preprocessing as training.
    """
    test_ds, test_df = get_dataset_from_csv(
        csv_path=TEST_CSV,
        batch_size=BATCH_SIZE,
        shuffle=False,                # keep original order for label alignment
        shuffle_buffer=1000,
        target_size=TARGET_IMAGE_SIZE,
        seed=42,
    )
    return test_ds, test_df

def evaluate():
    # ---------------------------------------------------------------------
    # 1️⃣ Load the saved model – no recompilation required (saved optimizer
    #    state is restored).  ``compile=False`` prevents Keras from trying to
    #    re‑compile with a possibly different optimizer.
    # ---------------------------------------------------------------------
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Saved model not found at {MODEL_PATH}")
    model = tf.keras.models.load_model(MODEL_PATH, compile=False)
    # Compile the model so that `evaluate` works (uses same settings as training)
    compile_model(model)

    # ---------------------------------------------------------------------
    # 2️⃣ Load the test dataset
    # ---------------------------------------------------------------------
    test_ds, test_df = load_test_dataset()
    num_test_samples = len(test_df)
    print(f"Test samples according to CSV: {num_test_samples}")
    # Verify that the DataFrame length matches the expected split size.
    expected_test_samples = 13048  # current split count – adjust if dataset changes
    if num_test_samples != expected_test_samples:
        print(
            f"⚠️  Test CSV contains {num_test_samples} rows (expected {expected_test_samples})."
        )

    # ---------------------------------------------------------------------
    # 3️⃣ Evaluate model on test data (loss & accuracy)
    # ---------------------------------------------------------------------
    loss, accuracy = model.evaluate(test_ds, verbose=2)
    print(f"Test loss: {loss:.4f}\nTest accuracy: {accuracy:.4f}")

    # ---------------------------------------------------------------------
    # 4️⃣ Generate predictions for every test image
    # ---------------------------------------------------------------------
    # ``model.predict`` returns probabilities for each class.
    probs = model.predict(test_ds, verbose=0)
    y_pred = np.argmax(probs, axis=1)
    # True labels – they are in the same order as the dataset because we did not shuffle.
    y_true = test_df["class_id"].values
    assert len(y_pred) == len(y_true) == num_test_samples, "Mismatch between predictions and true labels"

    # ---------------------------------------------------------------------
    # 5️⃣ Classification report (precision/recall/F1/support per class)
    # ---------------------------------------------------------------------
    report_dict = classification_report(
        y_true, y_pred, labels=LABELS, target_names=TARGET_NAMES, output_dict=True
    )
    # Convert to DataFrame for CSV output (exclude the aggregate rows for now).
    report_df = pd.DataFrame(report_dict).transpose()
    report_df.to_csv(REPORTS_DIR / "classification_report.csv", index=True)

    # ---------------------------------------------------------------------
    # 6️⃣ Confusion matrix and heat‑map plot
    # ---------------------------------------------------------------------
    cm = confusion_matrix(y_true, y_pred, labels=LABELS)
    pd.DataFrame(cm, index=TARGET_NAMES, columns=TARGET_NAMES).to_csv(
        REPORTS_DIR / "confusion_matrix.csv", index=True
    )

    plt.figure(figsize=(12, 10))
    sns.heatmap(
        cm,
        annot=False,
        fmt="d",
        cmap="Blues",
        xticklabels=TARGET_NAMES,
        yticklabels=TARGET_NAMES,
    )
    plt.title("SignSpeak – Test Set Confusion Matrix")
    plt.ylabel("True label")
    plt.xlabel("Predicted label")
    plt.tight_layout()
    plt.savefig(REPORTS_DIR / "confusion_matrix.png")
    plt.close()

    # ---------------------------------------------------------------------
    # 7️⃣ Summary JSON with loss/accuracy and a quick check on class coverage
    # ---------------------------------------------------------------------
    summary = {
        "test_loss": float(loss),
        "test_accuracy": float(accuracy),
        "num_test_samples": int(num_test_samples),
        "classes_present": [int(c) for c in set(y_true)],
    }
    with open(REPORTS_DIR / "test_evaluation_summary.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)

    # ---------------------------------------------------------------------
    # 8️⃣ Print helpful diagnostics – e.g., five lowest‑F1 classes
    # ---------------------------------------------------------------------
    f1_series = report_df["f1-score"] if "f1-score" in report_df.columns else report_df["f1"]
    lowest_f1 = f1_series.sort_values().head(5)
    print("\nFive classes with lowest F1‑score:")
    for cls, f1 in lowest_f1.items():
        print(f"  {cls}: {f1:.4f}")

if __name__ == "__main__":
    evaluate()
