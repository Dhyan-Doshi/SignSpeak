import sys
from pathlib import Path
import os
import pandas as pd

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.training.train import save_history, HISTORY_CSV

class MockHistory:
    def __init__(self):
        self.history = {
            'loss': [0.5, 0.4],
            'accuracy': [0.7, 0.8],
            'val_loss': [0.45, 0.35],
            'val_accuracy': [0.72, 0.78],
            'learning_rate': [0.001, 0.0005]
        }

# Remove existing CSV if any
if HISTORY_CSV.exists():
    os.remove(HISTORY_CSV)

mock = MockHistory()
save_history(mock)

# Read back CSV and print columns
df = pd.read_csv(HISTORY_CSV)
print('CSV columns:', list(df.columns))
print(df.head())
