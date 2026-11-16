"""
SignSpeak - ASL Dataset Visualization Tool

This script samples images from the ASL Alphabet training dataset and creates
a clean visual grid using Matplotlib. It helps inspect data quality, variety,
and hand gestures across different classes before any model training begins.
"""

import argparse
import random
from pathlib import Path
from PIL import Image
import matplotlib.pyplot as plt


def visualize_dataset(
    data_dir: Path,
    output_path: Path,
    num_classes: int = 6,
    samples_per_class: int = 5,
    seed: int = 42,
) -> None:
    """
    Randomly select images from alphabet classes and save a visual grid.

    Parameters:
        data_dir: Path to directory containing class subfolders (e.g. data/raw/asl_alphabet_train)
        output_path: Path where the output plot image will be saved (e.g. reports/dataset_samples.png)
        num_classes: Number of distinct classes to display (default: 6)
        samples_per_class: Number of sample images per class (default: 5)
        seed: Random seed for reproducibility (default: 42)
    """
    # -------------------------------------------------------------------------
    # 1. Set Random Seed for Reproducibility
    # -------------------------------------------------------------------------
    # Using a fixed seed guarantees the exact same images are selected
    # every time this script is executed.
    random.seed(seed)
    print(f"[*] Initialized random seed: {seed}")

    # -------------------------------------------------------------------------
    # 2. Validate Dataset Directory
    # -------------------------------------------------------------------------
    if not data_dir.exists():
        raise FileNotFoundError(
            f"Dataset directory not found at: {data_dir.resolve()}\n"
            "Please ensure the dataset is placed in 'data/raw/asl_alphabet_train/'."
        )

    # Find all subdirectories that represent single-letter alphabet classes (A-Z)
    all_class_dirs = [d for d in data_dir.iterdir() if d.is_dir()]
    alphabet_classes = sorted([d.name for d in all_class_dirs if len(d.name) == 1 and d.name.isalpha()])

    # Fallback to any class directory if specific alphabet single-letter folders are not found
    if not alphabet_classes:
        alphabet_classes = sorted([d.name for d in all_class_dirs])

    if len(alphabet_classes) < num_classes:
        raise ValueError(
            f"Expected at least {num_classes} classes, but only found {len(alphabet_classes)}."
        )

    # -------------------------------------------------------------------------
    # 3. Select Classes and Sample Images
    # -------------------------------------------------------------------------
    # Deterministically pick 'num_classes' distinct classes
    selected_classes = sorted(random.sample(alphabet_classes, num_classes))
    print(f"[*] Selected {len(selected_classes)} classes: {', '.join(selected_classes)}")
    print("-" * 60)

    # Supported image file extensions
    valid_extensions = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}

    # Store sampled image paths organized by class
    # Format: { 'A': [Path, Path, ...], 'B': [...] }
    sampled_images_by_class = {}

    for class_name in selected_classes:
        class_folder = data_dir / class_name
        image_paths = [
            f for f in class_folder.iterdir()
            if f.is_file() and f.suffix.lower() in valid_extensions
        ]

        if len(image_paths) < samples_per_class:
            raise ValueError(
                f"Class '{class_name}' contains only {len(image_paths)} images, "
                f"which is less than the requested {samples_per_class} samples."
            )

        # Randomly choose sample images from this class
        chosen_samples = random.sample(image_paths, samples_per_class)
        sampled_images_by_class[class_name] = chosen_samples

        # Print the count of sampled images per class as required
        print(f"  -> Sampled {len(chosen_samples)} images from class '{class_name}'")

    print("-" * 60)
    total_samples = num_classes * samples_per_class
    print(f"[*] Total images sampled: {total_samples}")

    # -------------------------------------------------------------------------
    # 4. Create Matplotlib Visualization Grid (6 rows x 5 columns)
    # -------------------------------------------------------------------------
    nrows = num_classes
    ncols = samples_per_class

    # Create figure with appropriate aspect ratio (width=15, height=18)
    fig, axes = plt.subplots(nrows=nrows, ncols=ncols, figsize=(ncols * 3, nrows * 3.2))

    # Add a main title for the entire figure
    fig.suptitle(
        f"SignSpeak — ASL Alphabet Samples ({num_classes} Classes × {samples_per_class} Images)\n"
        f"Reproducible Seed: {seed} | Resolution: 200×200",
        fontsize=16,
        fontweight="bold",
        y=0.995,
    )

    # -------------------------------------------------------------------------
    # 5. Load and Display Each Image Using Pillow
    # -------------------------------------------------------------------------
    for row_idx, class_name in enumerate(selected_classes):
        image_list = sampled_images_by_class[class_name]

        for col_idx, img_path in enumerate(image_list):
            ax = axes[row_idx, col_idx]

            # Load the original image with Pillow without modifying the file
            with Image.open(img_path) as img:
                # Convert to RGB to ensure standard color rendering in Matplotlib
                img_rgb = img.convert("RGB")
                ax.imshow(img_rgb)

            # Set descriptive title above each image
            ax.set_title(f"Class: {class_name} (#{col_idx + 1})", fontsize=11, pad=6)

            # Turn off coordinate axes for a clean display
            ax.axis("off")

    # Adjust spacing between subplots
    plt.tight_layout()

    # -------------------------------------------------------------------------
    # 6. Save the Output Figure
    # -------------------------------------------------------------------------
    output_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(output_path, dpi=200, bbox_inches="tight")
    plt.close(fig)

    print(f"[✓] Visualization successfully saved to: {output_path.resolve()}")


def main():
    parser = argparse.ArgumentParser(
        description="Visualize sample images from the SignSpeak ASL Alphabet dataset."
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=Path("data/raw/asl_alphabet_train"),
        help="Path to the ASL training dataset directory (default: data/raw/asl_alphabet_train)",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("reports/dataset_samples.png"),
        help="Path to save the generated image grid (default: reports/dataset_samples.png)",
    )
    parser.add_argument(
        "--num-classes",
        type=int,
        default=6,
        help="Number of classes to visualize (default: 6)",
    )
    parser.add_argument(
        "--samples-per-class",
        type=int,
        default=5,
        help="Number of images to sample per class (default: 5)",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Random seed for reproducibility (default: 42)",
    )

    args = parser.parse_args()

    visualize_dataset(
        data_dir=args.data_dir,
        output_path=args.output,
        num_classes=args.num_classes,
        samples_per_class=args.samples_per_class,
        seed=args.seed,
    )


if __name__ == "__main__":
    main()
