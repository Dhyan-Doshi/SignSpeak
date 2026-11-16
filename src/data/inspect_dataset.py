"""
SignSpeak - ASL Alphabet Dataset Inspection Tool
Checks dataset presence, class structure, image counts, dimensions, and image integrity.
"""

import argparse
import sys
from pathlib import Path
from typing import Dict, List, Set, Tuple

# 29 Expected Classes for ASL Alphabet Dataset (grassknoted/asl-alphabet)
EXPECTED_CLASSES = sorted([
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
    "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
    "U", "V", "W", "X", "Y", "Z", "del", "nothing", "space"
])

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def check_image(image_path: Path) -> Tuple[bool, Tuple[int, int] | None, str]:
    """
    Validates an image file, returns (is_valid, (width, height), error_message).
    Uses Pillow if available, otherwise basic file check.
    """
    try:
        from PIL import Image
        with Image.open(image_path) as img:
            img.verify()
        # verify() closes image, reopen to read size and mode
        with Image.open(image_path) as img:
            size = img.size  # (width, height)
            _ = img.mode
            return True, size, ""
    except ImportError:
        # Fallback if Pillow is not yet installed
        if image_path.stat().st_size > 0:
            return True, None, "Pillow not installed; verified non-zero file size"
        return False, None, "File is 0 bytes"
    except Exception as exc:
        return False, None, str(exc)


def inspect_dataset(data_dir: Path, sample_limit_per_class: int = 50) -> bool:
    """
    Inspects the dataset at data_dir.
    sample_limit_per_class: number of images per class to deeply verify dimensions/corruption
    (pass 0 or negative to check all images).
    """
    print("=" * 70)
    print(" SIGNSPEAK - ASL ALPHABET DATASET INSPECTOR")
    print("=" * 70)
    print(f"Target Directory: {data_dir.resolve()}\n")

    if not data_dir.exists():
        print(f"[STATUS: NOT FOUND] Directory does not exist: {data_dir}")
        print("\nExpected location for dataset:")
        print(f"  {data_dir.resolve()}")
        print("\nDataset source:")
        print("  https://www.kaggle.com/datasets/grassknoted/asl-alphabet")
        print("\nTo prepare:")
        print("  1. Download ASL Alphabet dataset from Kaggle.")
        print(f"  2. Extract the `asl_alphabet_train` folder into `{data_dir.parent.resolve()}`.")
        print(f"  3. Ensure structure is `{data_dir}/<class_name>/<image_files>`.\n")
        return False

    subdirs = [p for p in data_dir.iterdir() if p.is_dir()]
    if not subdirs:
        print(f"[STATUS: EMPTY] Found directory {data_dir}, but it contains no class folders.")
        return False

    found_classes = sorted([d.name for d in subdirs])
    found_set = set(found_classes)
    expected_set = set(EXPECTED_CLASSES)

    missing_classes = sorted(list(expected_set - found_set))
    unexpected_classes = sorted(list(found_set - expected_set))

    print(f"Class Analysis:")
    print(f"  - Expected classes : {len(EXPECTED_CLASSES)}")
    print(f"  - Detected classes : {len(found_classes)}")
    
    if missing_classes:
        print(f"  - Missing classes ({len(missing_classes)}): {', '.join(missing_classes)}")
    else:
        print("  - Missing classes  : None (All 29 classes found!)")

    if unexpected_classes:
        print(f"  - Unexpected classes ({len(unexpected_classes)}): {', '.join(unexpected_classes)}")

    print("\n" + "-" * 70)
    print(f"{'Class':<12} | {'Count':<8} | {'Sample Dimensions':<20} | {'Status'}")
    print("-" * 70)

    total_images = 0
    all_dimensions: Set[Tuple[int, int]] = set()
    corrupted_images: List[Tuple[str, str]] = []

    for class_name in found_classes:
        class_dir = data_dir / class_name
        image_files = [f for f in class_dir.iterdir() if f.suffix.lower() in SUPPORTED_EXTENSIONS]
        count = len(image_files)
        total_images += count

        dim_sample_str = "N/A"
        class_status = "OK"

        # Check sample images for dimensions and corruptions
        files_to_check = image_files if sample_limit_per_class <= 0 else image_files[:sample_limit_per_class]
        class_dims = set()

        for img_path in files_to_check:
            is_valid, dims, err = check_image(img_path)
            if not is_valid:
                corrupted_images.append((str(img_path), err))
                class_status = "CORRUPT DETECTED"
            elif dims:
                class_dims.add(dims)
                all_dimensions.add(dims)

        if class_dims:
            dim_sample_str = ", ".join(f"{w}x{h}" for w, h in list(class_dims)[:2])

        if count == 0:
            class_status = "EMPTY"

        print(f"{class_name:<12} | {count:<8} | {dim_sample_str:<20} | {class_status}")

    print("-" * 70)
    print(f"Total Images Detected: {total_images:,}")
    if all_dimensions:
        print(f"Detected Image Dimensions: {', '.join(f'{w}x{h}' for w, h in all_dimensions)}")
    
    if corrupted_images:
        print(f"\n[WARNING] Found {len(corrupted_images)} corrupted or unreadable images:")
        for path, err in corrupted_images[:10]:
            print(f"  - {path}: {err}")
        if len(corrupted_images) > 10:
            print(f"  ... and {len(corrupted_images) - 10} more.")
    else:
        print("Image Integrity: No corrupt images detected in sampled inspection.")

    print("\nSummary:")
    if not missing_classes and total_images > 0 and not corrupted_images:
        print("[SUCCESS] Dataset is properly structured and ready for preprocessing.")
        return True
    elif missing_classes:
        print("[INCOMPLETE] Dataset is missing expected classes.")
        return False
    else:
        print("[CAUTION] Dataset has warnings (see above).")
        return False


def main():
    parser = argparse.ArgumentParser(description="Inspect SignSpeak ASL Alphabet dataset.")
    parser.add_argument(
        "--data-dir",
        type=str,
        default="data/raw/asl_alphabet_train",
        help="Path to asl_alphabet_train directory (default: data/raw/asl_alphabet_train)"
    )
    parser.add_argument(
        "--sample-limit",
        type=int,
        default=50,
        help="Number of images per class to sample check for dimensions and corruption (0 for all, default: 50)"
    )
    args = parser.parse_args()
    success = inspect_dataset(Path(args.data_dir), sample_limit_per_class=args.sample_limit)
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
