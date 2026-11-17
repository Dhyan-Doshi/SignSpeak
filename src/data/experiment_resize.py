"""
SignSpeak - Phase 4: Image Resizing Experiment

This educational script demonstrates how image downsampling/resizing works.
It reads a sample ASL image from the processed training split, resizes it to
different resolutions (200x200, 128x128, 64x64), calculates pixel data volume,
and saves a visual side-by-side comparison.
"""

from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image
import matplotlib.pyplot as plt


def run_resize_experiment(
    csv_path: Path = Path("data/processed/train.csv"),
    output_path: Path = Path("reports/resize_comparison.png"),
) -> None:
    """
    Loads the first image from train.csv, creates resized versions,
    prints data volume statistics, and saves a side-by-side comparison figure.
    """
    print("=" * 65)
    print(" SIGNSPEAK — PHASE 4: IMAGE RESIZING EXPERIMENT")
    print("=" * 65)

    # -------------------------------------------------------------------------
    # Step 1: Read the first image entry from train.csv
    # -------------------------------------------------------------------------
    if not csv_path.exists():
        raise FileNotFoundError(
            f"Could not find training split at: {csv_path.resolve()}\n"
            "Please run 'src/data/preprocess_dataset.py' first to generate splits."
        )

    df = pd.read_csv(csv_path)
    if df.empty:
        raise ValueError(f"The training CSV file at {csv_path} is empty.")

    first_record = df.iloc[0]
    image_rel_path = first_record["image_path"]
    class_name = first_record["class_name"]
    class_id = first_record["class_id"]

    image_path = Path(image_rel_path)
    if not image_path.exists():
        raise FileNotFoundError(f"Image file does not exist at: {image_path.resolve()}")

    print(f"[*] Selected Sample Image : {image_path.as_posix()}")
    print(f"[*] Sign Class Name       : '{class_name}' (Class ID: {class_id})")
    print("-" * 65)

    # -------------------------------------------------------------------------
    # Step 2: Load the original image using Pillow and convert to RGB
    # -------------------------------------------------------------------------
    # Loading with .convert("RGB") ensures consistent 3-channel color representation
    # (Red, Green, Blue) regardless of how the file was stored on disk.
    with Image.open(image_path) as original_img:
        img_200 = original_img.convert("RGB")

    # -------------------------------------------------------------------------
    # Step 3: Generate resized versions (128x128 and 64x64)
    # -------------------------------------------------------------------------
    # Image.Resampling.LANCZOS is a high-quality downsampling filter that computes
    # pixel values using a weighted windowed sinc interpolation.
    img_128 = img_200.resize((128, 128), resample=Image.Resampling.LANCZOS)
    img_64 = img_200.resize((64, 64), resample=Image.Resampling.LANCZOS)

    images = [
        ("Original (200×200)", img_200),
        ("Resized (128×128)", img_128),
        ("Resized (64×64)", img_64),
    ]

    # -------------------------------------------------------------------------
    # Step 4: Inspect image shapes and calculate total pixel values
    # -------------------------------------------------------------------------
    # In computer vision, a color image is represented as a 3D tensor:
    # (Height, Width, Channels)
    # Total values = Height * Width * Channels
    print(f"{'Version':<22} | {'Array Shape (H, W, C)':<22} | {'Total Pixel Values':<18}")
    print("-" * 65)

    np_images = []
    for label, img in images:
        arr = np.array(img)
        np_images.append(arr)

        shape_str = f"{arr.shape[0]} × {arr.shape[1]} × {arr.shape[2]}"
        total_values = arr.size  # Total number of numerical elements in the array
        print(f"{label:<22} | {shape_str:<22} | {total_values:>14,} values")

    print("-" * 65)
    orig_values = np_images[0].size
    reduction_128 = ((orig_values - np_images[1].size) / orig_values) * 100
    reduction_64 = ((orig_values - np_images[2].size) / orig_values) * 100
    print(f"[*] Memory reduction for 128×128 : {reduction_128:.1f}% fewer values")
    print(f"[*] Memory reduction for 64×64   : {reduction_64:.1f}% fewer values")

    # -------------------------------------------------------------------------
    # Step 5: Display side-by-side comparison using Matplotlib
    # -------------------------------------------------------------------------
    # Create 1 row with 3 subplots side by side
    fig, axes = plt.subplots(nrows=1, ncols=3, figsize=(14, 5))

    fig.suptitle(
        f"SignSpeak — Image Resizing Experiment (Class: '{class_name}')\n"
        f"Trade-off: Resolution Quality vs. Computational Footprint",
        fontsize=14,
        fontweight="bold",
        y=1.02,
    )

    for idx, (label, arr) in enumerate(zip([t[0] for t in images], np_images)):
        ax = axes[idx]
        ax.imshow(arr)
        h, w, c = arr.shape
        ax.set_title(
            f"{label}\nShape: {h}×{w}×{c}\n({arr.size:,} values)",
            fontsize=11,
            pad=8,
        )
        ax.axis("off")  # Hide axis ticks for a clean visual presentation

    plt.tight_layout()

    # -------------------------------------------------------------------------
    # Step 6: Save the resulting comparison figure
    # -------------------------------------------------------------------------
    output_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(output_path, dpi=200, bbox_inches="tight")
    plt.close(fig)

    print(f"\n[✓] Comparison image saved to: {output_path.resolve()}")


if __name__ == "__main__":
    run_resize_experiment()
