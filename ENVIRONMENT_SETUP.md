# SignSpeak — Python Environment Setup & ML Guide

This document describes how to configure, activate, and manage the isolated Python virtual environment for **SignSpeak**.

---

## 1. Environment Overview

- **Python Version:** 3.11 (64-bit)
- **Virtual Environment Directory:** `.venv` (located at project root: `C:\Users\PRIME\SignSpeak\.venv`)
- **Isolation Policy:** All ML dependencies, tools, and scripts are strictly contained inside `.venv`. Global packages are never touched or modified.

---

## 2. Windows PowerShell Execution Policy (One-Time Setup)

On Windows, PowerShell might restrict running activation scripts by default. To permit running scripts for the current user:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

---

## 3. Activating the Virtual Environment

Open a PowerShell terminal at the root of the project (`SignSpeak`) and run:

```powershell
.\.venv\Scripts\Activate.ps1
```

Once activated, your prompt will show the prefix:
```text
(.venv) PS C:\Users\PRIME\SignSpeak>
```

---

## 4. Verifying the Active Interpreter

Always verify that `python` and `pip` point to the `.venv` directory:

```powershell
# Check interpreter path (must point to .venv\Scripts\python.exe)
python -c "import sys; print(sys.executable)"

# Check pip version and environment location
python -m pip --version
```

Expected output:
```text
C:\Users\PRIME\SignSpeak\.venv\Scripts\python.exe
pip X.Y.Z from C:\Users\PRIME\SignSpeak\.venv\Lib\site-packages\pip (python 3.11)
```

---

## 5. Installing & Updating Dependencies

Always invoke `pip` via `python -m pip` inside the activated `.venv`:

```powershell
# Upgrade pip inside .venv
python -m pip install --upgrade pip

# Install project dependencies
python -m pip install -r requirements.txt
```

---

## 6. Running Python Scripts

With `.venv` active, execute scripts using:

```powershell
# Run the ASL dataset inspection script
python src/data/inspect_dataset.py

# With custom parameters
python src/data/inspect_dataset.py --data-dir data/raw/asl_alphabet_train --sample-limit 100
```

Alternatively, if `.venv` is not active, you can invoke the virtual environment interpreter directly without activating:

```powershell
.\.venv\Scripts\python.exe src/data/inspect_dataset.py
```

---

## 7. Working with Jupyter Notebooks

To run Jupyter notebooks inside `.venv`:

```powershell
# Register the .venv kernel with Jupyter
python -m ipykernel install --user --name=signspeak --display-name="Python 3.11 (SignSpeak .venv)"

# Start Jupyter Lab / Notebook
jupyter notebook --notebook-dir=notebooks
```

---

## 8. Deactivating the Virtual Environment

To exit the virtual environment and return to normal shell state:

```powershell
deactivate
```

---

## 9. Reactivating After Restarting Antigravity / New Terminal

Whenever you open a new PowerShell terminal or restart Antigravity:

```powershell
cd C:\Users\PRIME\SignSpeak
.\.venv\Scripts\Activate.ps1
```

Verify with:
```powershell
python -c "import sys; print(sys.executable)"
```

---

## 10. Project Directory Layout

```text
SignSpeak/
├── .venv/                      # Isolated Python 3.11 virtual environment (gitignored)
├── app/                        # Next.js frontend pages and routes
├── components/                 # Frontend UI components (shadcn/ui, Tailwind)
├── data/
│   ├── raw/                    # Raw Kaggle ASL dataset (gitignored)
│   └── processed/              # Preprocessed arrays, augmented data (gitignored)
├── models/                     # Saved Keras (.keras/.h5) & TFLite models (gitignored)
├── notebooks/                  # Jupyter experimentation notebooks
├── reports/                    # Training metrics, confusion matrices, evaluation reports
├── src/
│   ├── data/                   # Dataset inspection, loading, preprocessing pipelines
│   ├── training/               # Model architectures and training loops
│   ├── evaluation/             # Model evaluation, benchmark, and test routines
│   └── prediction/             # Inference pipelines for real-time sign detection
├── ENVIRONMENT_SETUP.md        # Environment setup and activation guide
├── package.json                # Next.js frontend dependencies
├── pnpm-lock.yaml              # Frontend lockfile
├── requirements.txt            # Python ML dependencies
└── tsconfig.json               # TypeScript configuration
```
