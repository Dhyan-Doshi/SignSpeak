"""
SignSpeak — Phase 6.1: CPU Training Benchmark

This script executes a lightweight, single-epoch training benchmark on CPU
using a 1,000-sample training slice and a 200-sample validation slice.
It measures latency, throughput, memory consumption, and training dynamics.
"""

import os
import sys
import time
from pathlib import Path
from typing import Dict, Any

# Ensure project root is in sys.path when executed directly as a script
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# Suppress non-critical TensorFlow informational logs
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import psutil
import numpy as np
import tensorflow as tf

from src.data.image_pipeline import load_split_dataframe, create_dataset, TARGET_IMAGE_SIZE
from src.models.cnn_model import build_model
from src.models.compile_model import compile_model

# -----------------------------------------------------------------------------
# Benchmark Parameters
# -----------------------------------------------------------------------------
BENCHMARK_TRAIN_SAMPLES = 1000
BENCHMARK_VAL_SAMPLES = 200
BATCH_SIZE = 16
EPOCHS = 1
RANDOM_SEED = 42


class BenchmarkBatchTimer(tf.keras.callbacks.Callback):
    """Callback to record individual batch processing times during training."""
    def __init__(self):
        super().__init__()
        self.batch_times = []
        self._batch_start_time = 0.0

    def on_train_batch_begin(self, batch, logs=None):
        self._batch_start_time = time.perf_counter()

    def on_train_batch_end(self, batch, logs=None):
        duration = time.perf_counter() - self._batch_start_time
        self.batch_times.append(duration)


def run_benchmark() -> Dict[str, Any]:
    """
    Executes the CPU benchmark and returns a dictionary of measured metrics.
    """
    print("=" * 75)
    print(" SIGNSPEAK — PHASE 6.1: CPU TRAINING BENCHMARK")
    print("=" * 75)

    process = psutil.Process()
    # Baseline CPU & memory readings
    psutil.cpu_percent(interval=None)  # Reset system CPU utilization counter
    initial_ram_mb = process.memory_info().rss / (1024 * 1024)

    # Set seeds for reproducibility
    np.random.seed(RANDOM_SEED)
    tf.random.set_seed(RANDOM_SEED)

    # -------------------------------------------------------------------------
    # 1. Dataset Loading & Preparation
    # -------------------------------------------------------------------------
    print("\n[*] Step 1: Loading dataset slices using existing image pipeline...")
    t_data_start = time.perf_counter()

    train_csv = Path("data/processed/train.csv")
    val_csv = Path("data/processed/validation.csv")

    full_train_df = load_split_dataframe(train_csv)
    full_val_df = load_split_dataframe(val_csv)

    # Slice the benchmark subsets
    bench_train_df = full_train_df.iloc[:BENCHMARK_TRAIN_SAMPLES].copy()
    bench_val_df = full_val_df.iloc[:BENCHMARK_VAL_SAMPLES].copy()

    # Construct tf.data input pipelines
    # Train is shuffled; validation is unshuffled
    train_ds = create_dataset(
        image_paths=bench_train_df["image_path"],
        labels=bench_train_df["class_id"],
        batch_size=BATCH_SIZE,
        shuffle=True,
        shuffle_buffer=500,
        target_size=TARGET_IMAGE_SIZE,
        seed=RANDOM_SEED,
    )

    val_ds = create_dataset(
        image_paths=bench_val_df["image_path"],
        labels=bench_val_df["class_id"],
        batch_size=BATCH_SIZE,
        shuffle=False,
        target_size=TARGET_IMAGE_SIZE,
    )

    t_data_end = time.perf_counter()
    data_prep_time = t_data_end - t_data_start

    train_steps = int(np.ceil(BENCHMARK_TRAIN_SAMPLES / BATCH_SIZE))
    val_steps = int(np.ceil(BENCHMARK_VAL_SAMPLES / BATCH_SIZE))

    print(f"    Train Samples      : {BENCHMARK_TRAIN_SAMPLES:,} images ({train_steps} batches of size {BATCH_SIZE})")
    print(f"    Validation Samples : {BENCHMARK_VAL_SAMPLES:,} images ({val_steps} batches of size {BATCH_SIZE})")
    print(f"    Resolution         : {TARGET_IMAGE_SIZE[0]}×{TARGET_IMAGE_SIZE[1]} RGB")
    print(f"    Data Prep Latency  : {data_prep_time:.4f} s")

    # -------------------------------------------------------------------------
    # 2. Model Initialization & Compilation
    # -------------------------------------------------------------------------
    print("\n[*] Step 2: Initializing and compiling baseline CNN architecture...")
    t_model_start = time.perf_counter()

    model = build_model(input_shape=(TARGET_IMAGE_SIZE[0], TARGET_IMAGE_SIZE[1], 3), num_classes=29)
    model = compile_model(model, learning_rate=0.001)

    t_model_end = time.perf_counter()
    model_init_time = t_model_end - t_model_start

    print(f"    Model Name         : {model.name}")
    print(f"    Total Parameters   : {model.count_params():,}")
    print(f"    Init + Compile Time: {model_init_time:.4f} s")

    # -------------------------------------------------------------------------
    # 3. Benchmark Training Execution (Exactly 1 Epoch)
    # -------------------------------------------------------------------------
    print(f"\n[*] Step 3: Executing single-epoch benchmark on CPU ({train_steps} training steps)...")
    batch_timer = BenchmarkBatchTimer()

    t_train_start = time.perf_counter()
    history = model.fit(
        train_ds,
        epochs=EPOCHS,
        validation_data=val_ds,
        callbacks=[batch_timer],
        verbose=1,
    )
    t_train_end = time.perf_counter()
    train_duration = t_train_end - t_train_start

    # System & Resource Metrics
    cpu_utilization = psutil.cpu_percent(interval=None)
    peak_ram_mb = process.memory_info().rss / (1024 * 1024)
    ram_increase_mb = max(0.0, peak_ram_mb - initial_ram_mb)

    # -------------------------------------------------------------------------
    # 4. Metric Calculations
    # -------------------------------------------------------------------------
    time_per_step_ms = (train_duration / train_steps) * 1000
    images_per_second = BENCHMARK_TRAIN_SAMPLES / train_duration

    train_loss = float(history.history["loss"][-1])
    train_acc = float(history.history["accuracy"][-1])
    val_loss = float(history.history["val_loss"][-1])
    val_acc = float(history.history["val_accuracy"][-1])

    # Extrapolations for full dataset (60,887 training images)
    full_train_samples = len(full_train_df)
    full_val_samples = len(full_val_df)
    full_epoch_est_sec = (full_train_samples / images_per_second)
    full_epoch_est_min = full_epoch_est_sec / 60.0

    # -------------------------------------------------------------------------
    # 5. Display Benchmark Summary Report
    # -------------------------------------------------------------------------
    print("\n" + "=" * 75)
    print(" BENCHMARK PERFORMANCE RESULTS")
    print("=" * 75)
    print(f"{'Metric':<36} | {'Measured Value':<34}")
    print("-" * 75)
    print(f"{'Hardware Target':<36} | CPU (Local Machine)")
    print(f"{'Training Batch Size':<36} | {BATCH_SIZE}")
    print(f"{'Training Samples Used':<36} | {BENCHMARK_TRAIN_SAMPLES:,} images")
    print(f"{'Validation Samples Used':<36} | {BENCHMARK_VAL_SAMPLES:,} images")
    print(f"{'Dataset Prep Time':<36} | {data_prep_time:.4f} seconds")
    print(f"{'Model Init & Compile Time':<36} | {model_init_time:.4f} seconds")
    print(f"{'Total Training Duration (1 Epoch)':<36} | {train_duration:.2f} seconds")
    print(f"{'Average Time per Training Step':<36} | {time_per_step_ms:.1f} ms/step")
    print(f"{'Training Throughput':<36} | {images_per_second:.1f} images/second")
    print("-" * 75)
    print(f"{'Training Loss':<36} | {train_loss:.4f}")
    print(f"{'Training Accuracy':<36} | {train_acc * 100:.2f}%")
    print(f"{'Validation Loss':<36} | {val_loss:.4f}")
    print(f"{'Validation Accuracy':<36} | {val_acc * 100:.2f}%")
    print("-" * 75)
    print(f"{'CPU Utilization (Post-run)':<36} | {cpu_utilization:.1f}%")
    print(f"{'Peak Process RAM Usage':<36} | {peak_ram_mb:.1f} MB (+{ram_increase_mb:.1f} MB)")
    print("-" * 75)
    print(f"{'Est. Full Epoch Duration (60,887 imgs)':<36} | ~{full_epoch_est_sec:.1f} s (~{full_epoch_est_min:.1f} minutes)")
    print("=" * 75)

    return {
        "train_samples": BENCHMARK_TRAIN_SAMPLES,
        "val_samples": BENCHMARK_VAL_SAMPLES,
        "batch_size": BATCH_SIZE,
        "epochs": EPOCHS,
        "data_prep_time_s": data_prep_time,
        "model_init_time_s": model_init_time,
        "train_duration_s": train_duration,
        "time_per_step_ms": time_per_step_ms,
        "throughput_img_per_s": images_per_second,
        "train_loss": train_loss,
        "train_acc": train_acc,
        "val_loss": val_loss,
        "val_acc": val_acc,
        "cpu_utilization_pct": cpu_utilization,
        "peak_ram_mb": peak_ram_mb,
        "full_epoch_est_min": full_epoch_est_min,
    }


if __name__ == "__main__":
    try:
        run_benchmark()
    except Exception as exc:
        print(f"\n[!] Benchmark encountered an error: {exc}", file=sys.stderr)
        raise
