"""
SignSpeak — Phase 5.6: Baseline CNN Model Architecture

This module implements a lightweight Convolutional Neural Network (CNN)
for American Sign Language (ASL) alphabet classification (29 classes).

Architecture Overview:
----------------------
1. Input Layer: (128, 128, 3) normalized RGB image.
2. Feature Extractor (3 Convolutional Blocks):
   - Block 1: Conv2D (32 filters, 3x3, ReLU, Same) -> MaxPooling2D (2x2)
   - Block 2: Conv2D (64 filters, 3x3, ReLU, Same) -> MaxPooling2D (2x2)
   - Block 3: Conv2D (128 filters, 3x3, ReLU, Same)
3. Dimensionality Reduction:
   - GlobalAveragePooling2D: Aggregates spatial features into a 1D vector (128 values),
     dramatically reducing parameters compared to Flatten().
4. Classification Head:
   - Dense (128 neurons, ReLU): Fully-connected reasoning layer.
   - Dropout (0.3): Regularization to prevent overfitting on training gestures.
   - Dense (29 neurons, Softmax): Multi-class probability distribution across all 29 ASL signs.
"""

import os
from typing import Tuple

# Suppress non-critical TensorFlow logging messages
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"
import tensorflow as tf
from tensorflow.keras import Sequential, layers, Model

# Default Configuration
DEFAULT_INPUT_SHAPE: Tuple[int, int, int] = (128, 128, 3)
DEFAULT_NUM_CLASSES: int = 29


def build_model(
    input_shape: Tuple[int, int, int] = DEFAULT_INPUT_SHAPE,
    num_classes: int = DEFAULT_NUM_CLASSES,
    model_name: str = "signspeak_baseline_cnn",
) -> Model:
    """
    Builds and returns an uncompiled Keras Sequential CNN model for ASL recognition.

    Args:
        input_shape: Dimensions of input images (Height, Width, Channels). Default: (128, 128, 3).
        num_classes: Number of distinct output sign classes. Default: 29.
        model_name: Name identifier for the Keras model.

    Returns:
        tf.keras.Model: An uncompiled Sequential CNN ready for compilation and training.
    """
    model = Sequential(
        [
            # -----------------------------------------------------------------
            # 1. Input Specification
            # -----------------------------------------------------------------
            # Explicitly declares input tensor shape (128x128 pixels with 3 RGB color channels)
            layers.Input(shape=input_shape, name="input_image"),

            # -----------------------------------------------------------------
            # 2. Convolutional Block 1 (Low-level features: edges, contours, corners)
            # -----------------------------------------------------------------
            # Conv2D applies 32 separate 3x3 learnable filters across the image.
            # padding="same" ensures the output height/width remain 128x128.
            # ReLU (Rectified Linear Unit) introduces non-linearity by outputting max(0, x).
            layers.Conv2D(
                filters=32,
                kernel_size=(3, 3),
                padding="same",
                activation="relu",
                name="conv1_32",
            ),
            # MaxPooling2D downsamples spatial dimensions by taking the max value in each 2x2 window.
            # Reduces spatial resolution from 128x128 to 64x64, cutting memory footprint.
            layers.MaxPooling2D(pool_size=(2, 2), name="pool1"),

            # -----------------------------------------------------------------
            # 3. Convolutional Block 2 (Mid-level features: finger curves, hand textures)
            # -----------------------------------------------------------------
            # 64 filters capture richer, more complex spatial feature combinations.
            layers.Conv2D(
                filters=64,
                kernel_size=(3, 3),
                padding="same",
                activation="relu",
                name="conv2_64",
            ),
            # Reduces spatial resolution from 64x64 to 32x32.
            layers.MaxPooling2D(pool_size=(2, 2), name="pool2"),

            # -----------------------------------------------------------------
            # 4. Convolutional Block 3 (High-level features: full finger arrangements, hand poses)
            # -----------------------------------------------------------------
            # 128 filters capture class-discriminative gesture patterns.
            # Output shape: 32x32 spatial grid with 128 feature channels.
            layers.Conv2D(
                filters=128,
                kernel_size=(3, 3),
                padding="same",
                activation="relu",
                name="conv3_128",
            ),

            # -----------------------------------------------------------------
            # 5. Global Average Pooling (Spatial aggregation)
            # -----------------------------------------------------------------
            # Computes the average value across each 32x32 feature map.
            # Transforms shape (32, 32, 128) into a compact 1D vector of shape (128,).
            # Drastically reduces total parameters and enforces spatial translation invariance.
            layers.GlobalAveragePooling2D(name="global_avg_pool"),

            # -----------------------------------------------------------------
            # 6. Dense Layer (Classifier Reasoning)
            # -----------------------------------------------------------------
            # 128 fully-connected artificial neurons synthesize visual feature signals.
            layers.Dense(units=128, activation="relu", name="dense_features"),

            # -----------------------------------------------------------------
            # 7. Dropout Regularization
            # -----------------------------------------------------------------
            # Randomly zeroes out 30% of incoming unit activations during training passes.
            # Prevents feature co-adaptation and reduces overfitting.
            layers.Dropout(rate=0.3, name="dropout_0.3"),

            # -----------------------------------------------------------------
            # 8. Output Layer (Multi-class Prediction)
            # -----------------------------------------------------------------
            # 29 neurons corresponding to the 29 ASL classes (A-Z, del, nothing, space).
            # Softmax activation scales output logits into normalized probabilities summing to 1.0.
            layers.Dense(units=num_classes, activation="softmax", name="output_probabilities"),
        ],
        name=model_name,
    )

    return model


def verify_model() -> None:
    """
    Validates model instantiation, summary, output shape, parameter counts,
    and forward pass probability normalization using a dummy batch.
    """
    print("=" * 70)
    print(" SIGNSPEAK — PHASE 5.6: CNN MODEL ARCHITECTURE VERIFICATION")
    print("=" * 70)

    # 1. Build Model
    model = build_model()
    print("[✓] Model instantiated successfully.\n")

    # 2. Display Model Summary
    model.summary()
    print("-" * 70)

    # 3. Verify Output Shape
    expected_output_shape = (None, DEFAULT_NUM_CLASSES)
    actual_output_shape = model.output_shape
    print(f"Expected Output Shape : {expected_output_shape}")
    print(f"Actual Output Shape   : {actual_output_shape}")
    assert actual_output_shape == expected_output_shape, (
        f"Shape mismatch! Expected {expected_output_shape}, got {actual_output_shape}"
    )
    print("[✓] Output shape matches (None, 29).")

    # 4. Forward Pass with Dummy Batch (shape: 2, 128, 128, 3)
    dummy_input = tf.random.uniform(
        shape=(2, 128, 128, 3), minval=0.0, maxval=1.0, dtype=tf.float32
    )
    predictions = model(dummy_input, training=False)

    print(f"\nDummy Input Batch Shape : {dummy_input.shape}")
    print(f"Predictions Tensor Shape: {predictions.shape}")
    assert predictions.shape == (2, DEFAULT_NUM_CLASSES), (
        f"Prediction shape mismatch! Expected (2, 29), got {predictions.shape}"
    )
    print("[✓] Forward pass generated predictions of shape (2, 29).")

    # 5. Verify Softmax Normalization (Probabilities sum to ~1.0)
    prob_sums = tf.reduce_sum(predictions, axis=-1).numpy()
    print(f"\nProbability Sum Sample 0 : {prob_sums[0]:.7f}")
    print(f"Probability Sum Sample 1 : {prob_sums[1]:.7f}")
    assert tf.experimental.numpy.allclose(prob_sums, [1.0, 1.0], atol=1e-5), (
        f"Probabilities do not sum to 1! Got {prob_sums}"
    )
    print("[✓] Each prediction contains 29 probabilities that sum approximately to 1.0.")

    # 6. Parameter Counts
    total_params = model.count_params()
    trainable_params = sum(
        tf.size(w).numpy() for w in model.trainable_weights
    )
    non_trainable_params = sum(
        tf.size(w).numpy() for w in model.non_trainable_weights
    )

    print("\n" + "=" * 70)
    print(" PARAMETER COUNTS SUMMARY")
    print("=" * 70)
    print(f"Total Parameters         : {total_params:,}")
    print(f"Trainable Parameters     : {trainable_params:,}")
    print(f"Non-Trainable Parameters : {non_trainable_params:,}")
    print("=" * 70)


if __name__ == "__main__":
    verify_model()
