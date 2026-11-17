import sys
from pathlib import Path
import os
import numpy as np
import pandas as pd

# Add project root to sys.path
PROJECT_ROOT = Path('C:/Users/PRIME/SignSpeak').resolve()
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import tensorflow as tf
from src.models.cnn_model import build_model
from src.models.compile_model import compile_model
from src.training.callbacks import get_callbacks

# Create tiny synthetic dataset
num_samples = 20
img_height, img_width, channels = 128, 128, 3
num_classes = 29
X = np.random.rand(num_samples, img_height, img_width, channels).astype('float32')
y = np.random.randint(0, num_classes, size=(num_samples,))

# Build and compile model with a known learning rate
model = build_model()
# Use Adam with explicit learning_rate (TensorFlow 2.17 prefers 'learning_rate')
optimizer = tf.keras.optimizers.Adam(learning_rate=0.01)
model.compile(optimizer=optimizer,
              loss=tf.keras.losses.SparseCategoricalCrossentropy(from_logits=False),
              metrics=[tf.keras.metrics.SparseCategoricalAccuracy(name='accuracy')])

# Get callbacks – force a quick LR reduction after 1 epoch
callbacks = get_callbacks(
    early_stopping_patience=10,   # avoid early stop during test
    reduce_lr_patience=1,        # reduce after 1 epoch of no improvement
    reduce_lr_factor=0.5,
    min_learning_rate=1e-6,
    verbose=0,
)

# Fit for 2 epochs (validation same as training just for completeness)
history = model.fit(X, y,
                    epochs=2,
                    batch_size=8,
                    validation_data=(X, y),
                    callbacks=callbacks,
                    verbose=0)

# Print the captured learning rates
print('History keys:', list(history.history.keys()))
print('Learning rates per epoch:', history.history.get('learning_rate'))
print('Final optimizer learning rate:', tf.keras.backend.get_value(model.optimizer.learning_rate))
