
"""
SignSpeak - ASL Dataset Preprocessing and Splitting Tool (Phase 3)

This script performs deterministic indexing and stratified splitting of the
SignSpeak ASL dataset into Training (70%), Validation (15%), and Test (15%) sets.

Features:
- Discovers and alphabetically sorts all classes and image paths.
- Generates a persistent class-to-ID mapping saved as JSON.
- Uses scikit-learn's train_test_split with stratification and random_state=42.
- Exports split metadata to clean CSV files without loading or modifying images.
- Performs integrity checks (duplicate detection, class presence, disjoint splits).
"""

import argparse
import json
from pathlib import Path
from typing import Dict, List, Tuple
import pandas as pd
from sklearn.model_selection import train_test_split

# Canonical 29 ASL classes: A–Z (0–25), del (26), nothing (27), space (28)
# Fixed canonical order guarantees cross-platform consistency regardless of OS/filesystem
EXPECTED_CLASSES = [
    "A", "B", "C", "D", "E", "F", "G", "H", "I", "J",
    "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T",
    "U", "V", "W", "X", "Y", "Z", "del", "nothing", "space"
]

SUPPORTED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def discover_dataset(data_dir: Path) -> Tuple[List[str], List[Dict[str, str]]]:
    """
    Scans the dataset directory, validates that exactly the 29 expected class subfolders
    exist, and returns the canonical class names along with a list of image records.

    Raises:
        FileNotFoundError: If data_dir does not exist.
        ValueError: If any expected classes are missing or unexpected folders are found.
    """
    if not data_dir.exists():
        raise FileNotFoundError(
            f"Dataset directory not found at: {data_dir.resolve()}\n"
            "Please ensure the dataset is placed in 'data/raw/asl_alphabet_train/'."
        )

    # 1. Discover all subdirectories
    subdirs = [d for d in data_dir.iterdir() if d.is_dir()]
    if not subdirs:
        raise ValueError(f"No class subdirectories found inside {data_dir.resolve()}.")

    discovered_classes = set(d.name for d in subdirs)
    expected_set = set(EXPECTED_CLASSES)

    # 2. Strict Dataset Validation (Bug 1 Fix)
    missing_classes = sorted(list(expected_set - discovered_classes))
    unexpected_classes = sorted(list(discovered_classes - expected_set))

    if missing_classes or unexpected_classes:
        error_parts = ["Dataset validation failed!"]
        if missing_classes:
            error_parts.append(
                f"Missing {len(missing_classes)} expected class(es): {missing_classes}"
            )
        if unexpected_classes:
            error_parts.append(
                f"Found {len(unexpected_classes)} unexpected class(es): {unexpected_classes}"
            )
        error_parts.append(
            f"Expected exactly {len(EXPECTED_CLASSES)} classes: {EXPECTED_CLASSES}"
        )
        raise ValueError("\n".join(error_parts))

    # 3. Canonical class ordering (Bug 2 Fix)
    # Always use the canonical EXPECTED_CLASSES list (A–Z: 0–25, del: 26, nothing: 27, space: 28)
    # Never depend on WindowsPath, PosixPath, or filesystem sorting
    class_names = list(EXPECTED_CLASSES)
    records = []

    # 4. Iterate through each canonical class and discover image files
    for class_name in class_names:
        class_dir = data_dir / class_name
        # Sort image paths within each class folder for reproducibility
        image_files = sorted([
            f for f in class_dir.iterdir()
            if f.is_file() and f.suffix.lower() in SUPPORTED_EXTENSIONS
        ])

        for img_path in image_files:
            # Store image path with standard forward slashes (POSIX style)
            records.append({
                "image_path": img_path.as_posix(),
                "class_name": class_name,
            })

    return class_names, records


def create_and_save_mapping(class_names: List[str], mapping_file: Path) -> Dict[str, int]:
    """
    Assigns an integer class ID (0 to N-1) according to the canonical class order,
    and saves the dictionary to a JSON file.
    """
    class_to_id = {cls_name: idx for idx, cls_name in enumerate(class_names)}

    # Ensure parent directory exists
    mapping_file.parent.mkdir(parents=True, exist_ok=True)

    payload = {
        "num_classes": len(class_to_id),
        "class_to_id": class_to_id,
        "id_to_class": {idx: cls_name for cls_name, idx in class_to_id.items()},
    }

    with open(mapping_file, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    print(f"[✓] Class mapping saved to: {mapping_file.resolve()} ({len(class_to_id)} classes)")
    return class_to_id


def split_dataset(
    df: pd.DataFrame,
    random_state: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """
    Performs a two-step stratified split:
      Step 1: 70% Train, 30% Temp (Val + Test)
      Step 2: 30% Temp split 50/50 -> 15% Validation, 15% Test
    This guarantees exact 70% / 15% / 15% split proportions while preserving
    identical class distributions in all subsets.
    """
    # Step 1: Split into 70% Train and 30% Temp
    train_df, temp_df = train_test_split(
        df,
        test_size=0.30,
        random_state=random_state,
        stratify=df["class_id"],
    )

    # Step 2: Split 30% Temp into 15% Validation and 15% Test (50% of 30% is 15%)
    val_df, test_df = train_test_split(
        temp_df,
        test_size=0.50,
        random_state=random_state,
        stratify=temp_df["class_id"],
    )

    # Reset DataFrame indices for clean indexing
    train_df = train_df.reset_index(drop=True)
    val_df = val_df.reset_index(drop=True)
    test_df = test_df.reset_index(drop=True)

    return train_df, val_df, test_df


def validate_splits(
    full_df: pd.DataFrame,
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    test_df: pd.DataFrame,
    expected_classes: List[str],
) -> None:
    """
    Performs sanity and integrity checks:
    - Verifies exact total sample counts and expected split sizes.
    - Confirms no overlapping images across splits.
    - Confirms no duplicate images within any split.
    - Verifies all expected classes exist across all splits.
    """
    print("\n" + "=" * 60)
    print(" INTEGRITY & VALIDATION CHECKS")
    print("=" * 60)

    total_samples = len(full_df)
    train_samples = len(train_df)
    val_samples = len(val_df)
    test_samples = len(test_df)

    # 1. Total samples check
    assert (train_samples + val_samples + test_samples) == total_samples, (
        f"Split sizes sum ({train_samples + val_samples + test_samples}) does not equal total ({total_samples})!"
    )
    print(f"[✓] Sample Count Check: {total_samples:,} total = "
          f"{train_samples:,} train + {val_samples:,} val + {test_samples:,} test")

    # 2. Duplicate checks within splits
    assert train_df["image_path"].nunique() == train_samples, "Duplicate image paths found in train split!"
    assert val_df["image_path"].nunique() == val_samples, "Duplicate image paths found in validation split!"
    assert test_df["image_path"].nunique() == test_samples, "Duplicate image paths found in test split!"
    print("[✓] Intra-split Duplicate Check: Zero duplicates found in any split.")

    # 3. Disjoint check across splits (mutual exclusivity)
    train_set = set(train_df["image_path"])
    val_set = set(val_df["image_path"])
    test_set = set(test_df["image_path"])

    train_val_overlap = train_set & val_set
    train_test_overlap = train_set & test_set
    val_test_overlap = val_set & test_set

    assert not train_val_overlap, f"Found {len(train_val_overlap)} overlapping images between Train and Validation!"
    assert not train_test_overlap, f"Found {len(train_test_overlap)} overlapping images between Train and Test!"
    assert not val_test_overlap, f"Found {len(val_test_overlap)} overlapping images between Validation and Test!"
    print("[✓] Cross-split Disjoint Check: 100% mutually exclusive (0 leakage).")

    # 4. Class coverage check
    train_classes = set(train_df["class_name"])
    val_classes = set(val_df["class_name"])
    test_classes = set(test_df["class_name"])
    all_classes_set = set(expected_classes)

    missing_in_train = all_classes_set - train_classes
    missing_in_val = all_classes_set - val_classes
    missing_in_test = all_classes_set - test_classes

    assert not missing_in_train, f"Classes missing from train split: {missing_in_train}"
    assert not missing_in_val, f"Classes missing from validation split: {missing_in_val}"
    assert not missing_in_test, f"Classes missing from test split: {missing_in_test}"
    print(f"[✓] Class Coverage Check: All {len(expected_classes)} classes present in all splits.")


def print_distribution_table(
    class_names: List[str],
    train_df: pd.DataFrame,
    val_df: pd.DataFrame,
    test_df: pd.DataFrame,
) -> None:
    """
    Prints a clear, formatted distribution table displaying image counts
    per class across Train, Validation, and Test sets.
    """
    train_counts = train_df["class_name"].value_counts()
    val_counts = val_df["class_name"].value_counts()
    test_counts = test_df["class_name"].value_counts()

    print("\n" + "=" * 70)
    print(" PER-CLASS SPLIT DISTRIBUTION")
    print("=" * 70)
    print(f"{'Class':<12} | {'Train (70%)':<12} | {'Val (15%)':<12} | {'Test (15%)':<12} | {'Total':<10}")
    print("-" * 70)

    for cls in class_names:
        tr = train_counts.get(cls, 0)
        vl = val_counts.get(cls, 0)
        ts = test_counts.get(cls, 0)
        tot = tr + vl + ts
        print(f"{cls:<12} | {tr:<12} | {vl:<12} | {ts:<12} | {tot:<10}")

    total_count = len(train_df) + len(val_df) + len(test_df)
    train_pct = (len(train_df) / total_count) * 100
    val_pct = (len(val_df) / total_count) * 100
    test_pct = (len(test_df) / total_count) * 100

    print("-" * 70)
    print(f"{'TOTAL':<12} | {len(train_df):<12} | {len(val_df):<12} | {len(test_df):<12} | {total_count:<10}")
    print(f"{'PERCENTAGE':<12} | {train_pct:6.2f}%     | {val_pct:6.2f}%     | {test_pct:6.2f}%     | 100.00%")
    print("=" * 70)


def preprocess_dataset(
    data_dir: Path,
    output_dir: Path,
    mapping_file: Path,
    random_state: int = 42,
) -> None:
    """
    Main preprocessing pipeline:
    1. Discovers dataset paths.
    2. Builds class-to-ID mapping.
    3. Splits into train, validation, and test sets.
    4. Validates splits.
    5. Saves CSV files.
    6. Displays distribution summaries.
    """
    print("=" * 70)
    print(" SIGNSPEAK — PHASE 3: DATASET PREPROCESSING & SPLITTING")
    print("=" * 70)
    print(f"Data Directory   : {data_dir.resolve()}")
    print(f"Output Directory : {output_dir.resolve()}")
    print(f"Random State     : {random_state}")
    print("-" * 70)

    # 1. Discover all class folders and image paths
    class_names, records = discover_dataset(data_dir)
    print(f"[*] Discovered {len(class_names)} classes and {len(records):,} total image paths.")

    # 2. Build and save class mapping
    class_to_id = create_and_save_mapping(class_names, mapping_file)

    # 3. Create DataFrame of image records and assign class_id
    df = pd.DataFrame(records)
    df["class_id"] = df["class_name"].map(class_to_id)

    # Reorder columns: image_path, class_name, class_id
    df = df[["image_path", "class_name", "class_id"]]

    # 4. Perform stratified split (70% train, 15% validation, 15% test)
    train_df, val_df, test_df = split_dataset(df, random_state=random_state)

    # 5. Run validation and integrity checks
    validate_splits(df, train_df, val_df, test_df, EXPECTED_CLASSES)

    # 6. Save split DataFrames to CSV files
    output_dir.mkdir(parents=True, exist_ok=True)

    train_csv = output_dir / "train.csv"
    val_csv = output_dir / "validation.csv"
    test_csv = output_dir / "test.csv"

    train_df.to_csv(train_csv, index=False)
    val_df.to_csv(val_csv, index=False)
    test_df.to_csv(test_csv, index=False)

    print("\n" + "=" * 60)
    print(" CSV EXPORT COMPLETE")
    print("=" * 60)
    print(f"[✓] Train CSV      : {train_csv.resolve()} ({len(train_df):,} rows)")
    print(f"[✓] Validation CSV : {val_csv.resolve()} ({len(val_df):,} rows)")
    print(f"[✓] Test CSV       : {test_csv.resolve()} ({len(test_df):,} rows)")

    # 7. Print formatted per-class distribution table
    print_distribution_table(class_names, train_df, val_df, test_df)


def main():
    parser = argparse.ArgumentParser(
        description="Index, map, and stratify the SignSpeak ASL dataset into train, val, and test CSVs."
    )
    parser.add_argument(
        "--data-dir",
        type=Path,
        default=Path("data/raw/asl_alphabet_train"),
        help="Path to the raw ASL dataset folder (default: data/raw/asl_alphabet_train)",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("data/processed"),
        help="Path to output directory for split CSVs (default: data/processed)",
    )
    parser.add_argument(
        "--mapping-file",
        type=Path,
        default=Path("reports/class_mapping.json"),
        help="Path to save class-to-ID JSON mapping (default: reports/class_mapping.json)",
    )
    parser.add_argument(
        "--random-state",
        type=int,
        default=42,
        help="Random seed for deterministic stratified splitting (default: 42)",
    )

    args = parser.parse_args()

    preprocess_dataset(
        data_dir=args.data_dir,
        output_dir=args.output_dir,
        mapping_file=args.mapping_file,
        random_state=args.random_state,
    )


if __name__ == "__main__":
    main()
