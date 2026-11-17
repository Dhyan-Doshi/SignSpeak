"""
SignSpeak - Phase 4.3: TensorFlow tf.data Image Input Pipeline

This module builds an efficient, scalable, and memory-safe input pipeline for the
SignSpeak ASL dataset using the TensorFlow tf.data API.

Key Design Principles:
1. Lazy On-the-Fly Loading: Only image paths and labels are stored in memory;
   raw JPEG images are loaded, decoded, resized, and normalized on-demand during batching.
2. Zero In-Memory Dataset Caching: Does not cache 87,000 images in RAM, preventing OOM.
3. High Performance: Utilizes tf.data.AUTOTUNE for parallel mapping and prefetching.
4. Determinism & Integrity: Validates labels against canonical class mappings.
"""

import os
from pathlib import Path
from typing import Tuple, List, Union
import numpy as np
import pandas as pd

# Suppress non-critical TensorFlow logging messages (oneDNN info, CPU flags)
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf

# Target image resolution for model input
TARGET_IMAGE_SIZE: Tuple[int, int] = (128, 128)
NUM_CHANNELS: int = 3


def load_and_preprocess_image(
    image_path: tf.Tensor,
    label: tf.Tensor,
    target_size: Tuple[int, int] = TARGET_IMAGE_SIZE,
) -> Tuple[tf.Tensor, tf.Tensor]:
    """
    TensorFlow graph operation to load, decode, resize, and rescale an image.

    Args:
        image_path: String tensor holding the file path to the JPEG image.
        label: Integer tensor representing the canonical class ID.
        target_size: (height, width) tuple to resize the image to (default: 128x128).

    Returns:
        image: float32 tensor of shape (height, width, 3) normalized to [0.0, 1.0].
        label: int32 tensor representing the class ID.
    """
    # 1. Read binary JPEG file from disk
    raw_bytes = tf.io.read_file(image_path)

    # 2. Decode JPEG into a 3-channel RGB uint8 tensor
    image = tf.io.decode_jpeg(raw_bytes, channels=NUM_CHANNELS)

    # 3. Resize image to target dimensions (128x128) using bilinear interpolation
    image = tf.image.resize(image, target_size)

    # 4. Normalize pixel values from [0, 255] to [0.0, 1.0] as float32
    image = image / 255.0

    # Ensure values remain strictly within [0.0, 1.0] after interpolation
    image = tf.clip_by_value(image, 0.0, 1.0)

    # Cast label to standard int32
    label = tf.cast(label, tf.int32)

    return image, label


def create_dataset(
    image_paths: Union[List[str], pd.Series],
    labels: Union[List[int], pd.Series],
    batch_size: int = 32,
    shuffle: bool = False,
    shuffle_buffer: int = 1000,
    target_size: Tuple[int, int] = TARGET_IMAGE_SIZE,
    seed: int = 42,
) -> tf.data.Dataset:
    """
    Constructs a tf.data.Dataset pipeline from image paths and class labels.

    Args:
        image_paths: List or Series of image file path strings.
        labels: List or Series of integer class IDs.
        batch_size: Number of samples per batch.
        shuffle: If True, shuffles the dataset (should only be True for training).
        shuffle_buffer: Buffer size for dataset shuffling.
        target_size: Target (height, width) resolution.
        seed: Random seed for reproducible shuffling.

    Returns:
        tf.data.Dataset yielding batches of (images, labels).
    """
    # 1. Create dataset from tensor slices of file paths and labels
    # Storing only strings and integers in memory consumes < 10 MB for 87k items
    paths_tensor = tf.constant(list(image_paths), dtype=tf.string)
    labels_tensor = tf.constant(list(labels), dtype=tf.int32)
    dataset = tf.data.Dataset.from_tensor_slices((paths_tensor, labels_tensor))

    # 2. Shuffle training data only
    if shuffle:
        dataset = dataset.shuffle(
            buffer_size=shuffle_buffer,
            seed=seed,
            reshuffle_each_iteration=True,
        )

    # 3. Parallel image loading, decoding, resizing, and normalization
    # AUTOTUNE dynamically adjusts thread pool size based on CPU cores
    dataset = dataset.map(
        lambda p, l: load_and_preprocess_image(p, l, target_size=target_size),
        num_parallel_calls=tf.data.AUTOTUNE,
    )

    # 4. Batch the preprocessed samples
    dataset = dataset.batch(batch_size)

    # 5. Prefetch batches to overlap data preprocessing with model execution
    # Note: We intentionally do NOT use .cache() to prevent exhausting system RAM
    dataset = dataset.prefetch(buffer_size=tf.data.AUTOTUNE)

    return dataset


def load_split_dataframe(csv_path: Path) -> pd.DataFrame:
    """
    Loads and validates a split CSV file (train, validation, or test).
    """
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Split CSV file not found at: {csv_path.resolve()}\n"
            "Please ensure 'src/data/preprocess_dataset.py' has been executed."
        )

    df = pd.read_csv(csv_path)
    required_cols = {"image_path", "class_name", "class_id"}
    if not required_cols.issubset(df.columns):
        raise ValueError(
            f"CSV file {csv_path} is missing required columns. "
            f"Expected {required_cols}, found {set(df.columns)}"
        )

    return df


def get_dataset_from_csv(
    csv_path: Path,
    batch_size: int = 32,
    shuffle: bool = False,
    shuffle_buffer: int = 1000,
    target_size: Tuple[int, int] = TARGET_IMAGE_SIZE,
    seed: int = 42,
) -> Tuple[tf.data.Dataset, pd.DataFrame]:
    """
    Convenience wrapper to construct a tf.data.Dataset directly from a split CSV.
    """
    df = load_split_dataframe(csv_path)
    dataset = create_dataset(
        image_paths=df["image_path"],
        labels=df["class_id"],
        batch_size=batch_size,
        shuffle=shuffle,
        shuffle_buffer=shuffle_buffer,
        target_size=target_size,
        seed=seed,
    )
    return dataset, df


def verify_pipeline() -> None:
    """
    Performs initial verification of the TensorFlow image input pipeline:
    1. Loads the first 5 samples from train.csv.
    2. Inspects batch shapes, dtypes, and pixel value ranges.
    3. Verifies extracted batch labels correspond exactly to CSV entries.
    4. Demonstrates train (shuffled), val (unshuffled), and test (unshuffled) pipelines.
    """
    print("=" * 70)
    print(" SIGNSPEAK — PHASE 4.3: TENSORFLOW IMAGE PIPELINE VERIFICATION")
    print("=" * 70)

    train_csv = Path("data/processed/train.csv")
    val_csv = Path("data/processed/validation.csv")
    test_csv = Path("data/processed/test.csv")

    # -------------------------------------------------------------------------
    # Part 1: Initial 5-Sample Batch Verification
    # -------------------------------------------------------------------------
    print("\n--- Part 1: Inspecting 5-Sample Training Batch ---")
    train_df = load_split_dataframe(train_csv)
    sample_df = train_df.iloc[:5].copy()

    # Create dataset with batch_size=5 (unshuffled to strictly match CSV order)
    sample_dataset = create_dataset(
        image_paths=sample_df["image_path"],
        labels=sample_df["class_id"],
        batch_size=5,
        shuffle=False,
        target_size=TARGET_IMAGE_SIZE,
    )

    # Extract single batch of 5 samples
    batch_images, batch_labels = next(iter(sample_dataset))

    # Compute tensor statistics
    img_shape = batch_images.shape
    lbl_shape = batch_labels.shape
    img_dtype = batch_images.dtype
    lbl_dtype = batch_labels.dtype
    min_pixel_val = float(tf.reduce_min(batch_images))
    max_pixel_val = float(tf.reduce_max(batch_images))

    print(f"Batch Image Shape       : {img_shape} (Batch, Height, Width, Channels)")
    print(f"Batch Label Shape       : {lbl_shape}")
    print(f"Image Tensor Data Type  : {img_dtype}")
    print(f"Label Tensor Data Type  : {lbl_dtype}")
    print(f"Minimum Pixel Value     : {min_pixel_val:.6f} (Expected: >= 0.0)")
    print(f"Maximum Pixel Value     : {max_pixel_val:.6f} (Expected: <= 1.0)")

    # Assertions for safety
    assert img_shape == (5, 128, 128, 3), f"Unexpected image shape: {img_shape}"
    assert lbl_shape == (5,), f"Unexpected label shape: {lbl_shape}"
    assert img_dtype == tf.float32, f"Unexpected image dtype: {img_dtype}"
    assert lbl_dtype == tf.int32, f"Unexpected label dtype: {lbl_dtype}"
    assert 0.0 <= min_pixel_val <= max_pixel_val <= 1.0, "Pixel values out of [0, 1] range!"

    # -------------------------------------------------------------------------
    # Part 2: Verify Extracted Labels Match CSV Rows
    # -------------------------------------------------------------------------
    print("\n--- Part 2: Verifying Label Correspondence with CSV ---")
    print(f"{'Idx':<4} | {'Image File':<40} | {'Batch ID':<9} | {'CSV ID':<7} | {'Class':<8} | {'Status'}")
    print("-" * 80)

    extracted_labels = batch_labels.numpy()
    all_matched = True

    for i in range(5):
        row = sample_df.iloc[i]
        csv_path = row["image_path"]
        csv_id = int(row["class_id"])
        csv_name = row["class_name"]
        batch_id = int(extracted_labels[i])

        status = "MATCH [PASS]" if batch_id == csv_id else "MISMATCH [FAIL]"
        if batch_id != csv_id:
            all_matched = False

        print(f"{i:<4} | {csv_path:<40} | {batch_id:<9} | {csv_id:<7} | {csv_name:<8} | {status}")

    assert all_matched, "Label verification failed: batch labels do not match CSV class IDs!"
    print(f"\n[✓] Label Integrity Check: 5/5 samples match expected CSV class IDs.")

    # -------------------------------------------------------------------------
    # Part 3: Inspect Full Train, Validation, and Test Pipelines
    # -------------------------------------------------------------------------
    print("\n--- Part 3: Full Dataset Pipeline Configurations ---")
    val_df = load_split_dataframe(val_csv)
    test_df = load_split_dataframe(test_csv)

    train_ds = create_dataset(train_df["image_path"], train_df["class_id"], batch_size=32, shuffle=True)
    val_ds = create_dataset(val_df["image_path"], val_df["class_id"], batch_size=32, shuffle=False)
    test_ds = create_dataset(test_df["image_path"], test_df["class_id"], batch_size=32, shuffle=False)

    print(f"Train Dataset      : {len(train_df):,} samples | Batch size: 32 | Shuffled: TRUE  (buffer=1000)")
    print(f"Validation Dataset : {len(val_df):,} samples | Batch size: 32 | Shuffled: FALSE (unshuffled)")
    print(f"Test Dataset       : {len(test_df):,} samples | Batch size: 32 | Shuffled: FALSE (unshuffled)")
    print(f"Dataset Element Spec: {train_ds.element_spec}")
    print("\n[✓] Pipeline ready for future model training and evaluation.")


if __name__ == "__main__":
    verify_pipeline()
