# SignSpeak

Real-time American Sign Language (ASL) fingerspelling recognizer combining client-side MediaPipe hand landmark tracking, 128×128 ROI extraction, and a TensorFlow CNN served via FastAPI.

![SignSpeak Landing Page](docs/assets/home-landing.png)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Recognition & ROI Pipeline](#recognition--roi-pipeline)
- [Feedback Collection & Dataset Review](#feedback-collection--dataset-review)
- [Fine-Tuning Pipeline (Experimental)](#fine-tuning-pipeline-experimental)
- [Project Structure](#project-structure)
- [Prerequisites & Installation](#prerequisites--installation)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Reference](#api-reference)
- [Model & Dataset Information](#model--dataset-information)
- [Current Limitations & Future Work](#current-limitations--future-work)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

SignSpeak is a computer vision web application built to recognize static **American Sign Language (ASL) alphabet signs** (`A–Z`, plus `del`, `nothing`, and `space`) through a standard webcam.

Models trained on curated static datasets often struggle under real-world webcam conditions—varying lighting, camera angles, skin tones, and cluttered backgrounds. SignSpeak addresses this gap in two stages:

1. **Isolated Hand Framing (ROI Extraction):** Client-side MediaPipe Hand Landmarker locates the 21 hand landmarks in real time and extracts a padded `1:1` square crop around the hand before sending it to the classifier.
2. **Human-in-the-Loop Feedback Collection:** Users can confirm correct predictions or relabel misclassifications directly in the browser, building a persistent `128×128` RGB webcam dataset for future domain adaptation.

> **Scope Note:** SignSpeak currently recognizes **individual static ASL alphabet signs** (fingerspelling), not continuous signed sentences or dynamic motion-based signs (`J` and `Z` are static frame approximations). Webcam recognition accuracy is actively being improved through collected feedback samples.

---

## Key Features

- **Real-Time Hand Landmark Overlay:** Runs `@mediapipe/tasks-vision` (`HandLandmarker`) in the browser to detect 21 hand keypoints and render a mirrored green skeleton and corner-bracket ROI overlay.
- **128×128 Square ROI Cropping:** Isolates the hand from background clutter with proportional padding (`25%` of hand dimension, minimum `20px`) and studio-neutral boundary fill (`#705b70`), falling back to the full frame if no hand is detected.
- **Live CNN Inference & Stability Smoothing:** Sends `128×128` JPEG crops to a FastAPI `/predict` endpoint every `450ms` and applies a 3-consecutive-frame confidence filter (`>= 0.45`) before appending letters to the fingerspelling buffer.
- **Webcam Feedback & Correction:** Captures the exact `128×128` ROI sent to the model so users can **Confirm**, **Correct** (across all 29 canonical classes), or **Discard** samples.
- **Dataset Progress Dashboard:** Displays total saved samples, confirmed vs. user-corrected counts, a 29-class distribution grid highlighting underrepresented classes, and sample deletion.
- **Experimental Fine-Tuning Backend:** Includes a separate candidate-model fine-tuning script and FastAPI background-task endpoints that preserve the original `models/saved/best_model.keras` checkpoint.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js `16.4.3`, React `19`, TypeScript `5.7.3`, Tailwind CSS `4.3.3`, Lucide Icons |
| **Client Vision** | `@mediapipe/tasks-vision` (`HandLandmarker` WebAssembly / GPU delegate), HTML5 Canvas |
| **Backend API** | FastAPI, Uvicorn, Pillow, NumPy |
| **ML & Training** | TensorFlow `2.16–2.17`, Keras, pandas, scikit-learn, OpenCV, Matplotlib, Seaborn |

---

## System Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (Next.js + React)"]
        CAM["Webcam Stream<br/>(1280×720)"] --> MP["MediaPipe HandLandmarker<br/>(21 landmarks)"]
        MP --> OVERLAY["Canvas Overlay<br/>(Mirrored Green Skeleton)"]
        MP --> ROI["extractSignFrameRoi()<br/>(1:1 Crop → 128×128 JPEG)"]
        ROI -->|"450ms loop"| API_PRED["POST /predict"]
        ROI -->|"Confirm / Correct"| API_SAVE["POST /feedback/save"]
    end

    subgraph Backend["FastAPI Backend (127.0.0.1:8000)"]
        API_PRED --> PREP["preprocess_image_bytes()<br/>(Decode RGB → Resize 128×128 → /255.0)"]
        PREP --> MODEL["Keras CNN<br/>(models/saved/best_model.keras)"]
        MODEL -->|"label, confidence, top3"| Browser

        API_SAVE --> STORE["data/feedback/images/<class>/<br/>+ metadata.jsonl"]
        FT_API["/fine_tune/* (Experimental)"] -.-> FT_SCRIPT["src/training/fine_tune.py"]
        STORE -.-> FT_SCRIPT
        FT_SCRIPT -.-> CAND["models/candidates/<br/>+ reports/"]
    end
```

---

## Recognition & ROI Pipeline

![Live Webcam Recognition and 128×128 Hand ROI](docs/assets/live-recognition.jpg)

1. **Video Capture:** [`components/Recognizer.tsx`](components/Recognizer.tsx) requests a `1280×720` user-facing webcam stream and renders it mirrored (`scaleX(-1)`) with `object-cover` inside a `4:3` viewport.
2. **Landmark Detection:** A `requestAnimationFrame` loop throttled to ~30 fps (`33ms`) runs `HandLandmarker.detect(video)` and draws the 21-point hand skeleton and corner ROI brackets onto an aligned `object-cover` overlay canvas.
3. **Webcam ROI Extraction (`extractSignFrameRoi`):**
   - Computes the tight bounding box `(minX, minY, maxX, maxY)` across all 21 landmarks in video pixel space.
   - Calculates a square side length `maxDim + 2 * max(20, maxDim * 0.25)`.
   - Draws the square region onto an offscreen canvas pre-filled with `#705b70` (handling frame edges cleanly without distortion).
   - Downsamples with high-quality smoothing to **`128×128`**.
   - If no hand landmarks are detected, it falls back to the full camera frame.
4. **Server Preprocessing & Inference:** [`backend/utils/preprocessing.py`](backend/utils/preprocessing.py) decodes the uploaded JPEG as 3-channel RGB, resizes to `(128, 128)`, normalizes pixel values to `[0.0, 1.0]` (`float32`), and runs inference on the loaded Keras model in [`backend/models/loader.py`](backend/models/loader.py).
5. **Stability Smoothing:** When `confidence >= 0.45` and `label !== 'nothing'` for 3 consecutive captures, the frontend commits the letter (or applies `space` / `del`) to the live transcript.

---

## Feedback Collection & Dataset Review

![Recognizer and Feedback Interface](docs/assets/recognizer-feedback.png)

Inside the **Feedback & Collection** mode of [`components/Recognizer.tsx`](components/Recognizer.tsx):

1. Each `128×128` crop sent to `/predict` is staged with the model's predicted label and confidence.
2. The user can:
   - **Confirm** the predicted label (`source: "confirmed"`).
   - **Mark Incorrect** and select the true label from the canonical 29-class list (`source: "corrected"`).
   - **Discard** the frame (nothing is saved).
3. Confirmed and corrected samples are saved via `POST /feedback/save` as `128×128` RGB JPEGs under `data/feedback/images/<class_label>/` with JSONL records in `data/feedback/metadata.jsonl`.

![Dataset Progress Dashboard](docs/assets/dataset-review.png)

The **Dataset Progress** tab ([`components/DatasetReview.tsx`](components/DatasetReview.tsx)) queries `/feedback/stats` and `/feedback/samples` to display:
- Total saved samples, confirmed count, and user-corrected count.
- A 29-class distribution grid flagging classes that need more data.
- A filterable gallery of recent `128×128` samples with per-sample deletion (`DELETE /feedback/samples/{sample_id}`).

---

## Fine-Tuning Pipeline (Experimental)

> **Status: Experimental / Work in Progress.** The backend fine-tuning module and API endpoints are implemented, but the standalone [`components/FineTunePanel.tsx`](components/FineTunePanel.tsx) component is not yet wired into the main [`components/Recognizer.tsx`](components/Recognizer.tsx) tab navigation, and fine-tuning has not been executed or benchmarked on a complete 29-class webcam dataset.

When triggered via `src/training/fine_tune.py` or `POST /fine_tune/fine_tune`:
- Loads `models/saved/best_model.keras` into a fresh `build_model()` instance without ever overwriting the original checkpoint.
- Uses `src/data/image_pipeline.create_dataset` (`128×128` RGB, `[0.0, 1.0]` normalization) and `compile_model(..., learning_rate=1e-4)` with `EarlyStopping`, `ReduceLROnPlateau`, and `ModelCheckpoint`.
- Requires every one of the 29 classes to have at least `5` samples in **both** the training and validation splits (minimum `290` total samples across all 29 classes).
- Saves candidate checkpoints to `models/candidates/<timestamp>_candidate.keras` and writes evaluation reports (comparing original vs. candidate on the same validation set) to `reports/`.
- **Known Limitation:** Feedback records do not currently store a `session_id`, so `fine_tune.py` falls back to a stratified sample-level `80/20` split (`GroupShuffleSplit` is only used if `session_id` is present).

---

## Project Structure

```text
SignSpeak/
├── app/                        # Next.js App Router pages and global styles
│   ├── layout.tsx
│   └── page.tsx                # Landing page & Recognizer view switcher
├── backend/                    # FastAPI inference, feedback, and fine-tuning API
│   ├── main.py                 # FastAPI app, CORS, static /feedback/images mount
│   ├── models/loader.py        # Loads models/saved/best_model.keras at startup
│   ├── routers/
│   │   ├── predict.py          # POST /predict
│   │   ├── feedback.py         # /feedback/* CRUD & stats endpoints
│   │   └── fine_tune.py        # /fine_tune/* experimental background task endpoints
│   └── utils/preprocessing.py  # 128×128 RGB tensor preprocessing
├── components/                 # React UI components
│   ├── Recognizer.tsx          # Webcam, MediaPipe overlay, ROI cropper, feedback UI
│   ├── DatasetReview.tsx       # Dataset stats, 29-class grid, sample gallery
│   ├── FineTunePanel.tsx       # Standalone fine-tuning UI (not yet wired into tabs)
│   ├── Masthead.tsx
│   ├── Plate.tsx
│   └── Footer.tsx
├── docs/assets/                # Documentation screenshots
├── public/
│   └── hand_landmarker.task    # MediaPipe Hand Landmarker model bundle
├── reports/
│   ├── class_mapping.json      # Canonical 29-class ID <-> label mapping
│   ├── test_evaluation_summary.json
│   ├── confusion_matrix.png
│   └── dataset_samples.png
├── src/                        # Offline ML data, model, training, and evaluation modules
│   ├── data/                   # Dataset inspection, preprocessing, tf.data pipeline
│   ├── models/                 # CNN architecture (cnn_model.py) & compilation
│   ├── training/               # train.py, callbacks.py, benchmark.py, fine_tune.py
│   └── evaluation/             # evaluate_model.py
├── .env.example
├── .gitignore
├── ENVIRONMENT_SETUP.md
├── package.json
└── requirements.txt
```

---

## Prerequisites & Installation

- **Python:** 3.11 (64-bit)
- **Node.js:** 18+ with `pnpm` (project uses `pnpm@12.3.4`)
- **Model File:** Place the trained Keras checkpoint at `models/saved/best_model.keras` (ignored by Git).

### 1. Python Environment (ML & Backend)

```powershell
# Create and activate virtual environment (Windows PowerShell)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install core ML dependencies
python -m pip install --upgrade pip
python -m pip install -r requirements.txt

# Install FastAPI backend server dependencies
python -m pip install fastapi uvicorn python-multipart
```

See [`ENVIRONMENT_SETUP.md`](ENVIRONMENT_SETUP.md) for additional Windows PowerShell and Jupyter setup notes.

### 2. Frontend Dependencies

```powershell
pnpm install
```

---

## Environment Configuration

The backend accepts an optional frontend origin for CORS (defaults to `http://localhost:3000`):

```powershell
Copy-Item .env.example .env
```

`.env.example`:
```env
SIGN_SPEAK_FRONTEND_ORIGIN=http://localhost:3000
```

---

## Running the Application

Start the **FastAPI backend** and **Next.js frontend** in separate terminals from the repository root:

### Terminal 1 — Backend (`http://127.0.0.1:8000`)

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

### Terminal 2 — Frontend (`http://localhost:3000`)

```powershell
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in a modern browser and allow webcam access when prompted.

---

## API Reference

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Returns API health, model load status, and class count. |
| `POST` | `/predict` | Accepts a JPEG image (`image` form field) and returns top prediction + top 3 probabilities. |
| `GET` | `/feedback/classes` | Returns the canonical 29-class list. |
| `GET` | `/feedback/stats` | Returns total, confirmed, corrected, and per-class sample counts. |
| `GET` | `/feedback/samples` | Lists recent collected samples (supports `limit` and `class_label` query params). |
| `POST` | `/feedback/save` | Saves a confirmed/corrected `128×128` sample and appends to `metadata.jsonl`. |
| `DELETE` | `/feedback/samples/{sample_id}` | Deletes a collected sample image and its metadata record. |
| `POST` | `/fine_tune/fine_tune` | *(Experimental)* Launches background fine-tuning and returns `task_id`. |
| `GET` | `/fine_tune/fine_tune/{task_id}` | *(Experimental)* Polls persisted fine-tuning status (`RUNNING`, `SUCCESS`, `FAILED`). |

### Example: `POST /predict`

Request (`multipart/form-data` with JPEG file `image`):
```bash
curl -X POST http://127.0.0.1:8000/predict -F "image=@roi_crop.jpg"
```

Response:
```json
{
  "class_id": 0,
  "label": "A",
  "confidence": 0.9421,
  "top3": [
    { "class_id": 0, "label": "A", "confidence": 0.9421 },
    { "class_id": 18, "label": "S", "confidence": 0.0312 },
    { "class_id": 12, "label": "M", "confidence": 0.0104 }
  ]
}
```

### Example: `GET /health`

```json
{
  "status": "ok",
  "model_loaded": true,
  "num_classes": 29
}
```

---

## Model & Dataset Information

### CNN Architecture (`src/models/cnn_model.py`)

The classifier (`signspeak_baseline_cnn`) is a lightweight Sequential CNN taking `(128, 128, 3)` RGB tensors normalized to `[0.0, 1.0]`:

- **Block 1:** `Conv2D(32, 3×3, same, relu)` → `MaxPooling2D(2×2)` → `(64, 64, 32)`
- **Block 2:** `Conv2D(64, 3×3, same, relu)` → `MaxPooling2D(2×2)` → `(32, 32, 64)`
- **Block 3:** `Conv2D(128, 3×3, same, relu)` → `(32, 32, 128)`
- **Head:** `GlobalAveragePooling2D` → `Dense(128, relu)` → `Dropout(0.3)` → `Dense(29, softmax)`

### Canonical Classes (`reports/class_mapping.json`)

29 classes in fixed order: `A–Z` (`0–25`), `del` (`26`), `nothing` (`27`), `space` (`28`).

### Offline Test Evaluation (`reports/test_evaluation_summary.json`)

Evaluated on **13,048** held-out samples from the processed dataset split (not live webcam footage):
- **Test Loss:** `0.0273`
- **Test Accuracy:** `99.11%` (`0.9911`)

> **Important:** High accuracy on the static offline dataset does **not** translate directly to uncalibrated webcam conditions due to domain shift (lighting, camera sensor noise, background, and hand framing differences).

| Dataset Samples | Offline Confusion Matrix |
| :---: | :---: |
| ![Dataset Samples](reports/dataset_samples.png) | ![Confusion Matrix](reports/confusion_matrix.png) |

---

## Current Limitations & Future Work

- **Static Alphabet Only:** Recognizes individual letters (`A–Z`, `del`, `nothing`, `space`), not full ASL words, grammar, or continuous motion signs.
- **Webcam Domain Gap:** Background clutter, low light, and hand orientation can reduce live confidence compared to the static training set.
- **No Session Tracking in Feedback Metadata:** Collected samples do not yet record a `session_id`, meaning `fine_tune.py` cannot enforce session-level train/validation grouping on legacy records.
- **Fine-Tuning UI Integration:** `components/FineTunePanel.tsx` needs to be integrated into [`components/Recognizer.tsx`](components/Recognizer.tsx) and validated once sufficient per-class webcam samples are collected.

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/your-change`).
2. Keep `models/saved/best_model.keras` and `data/feedback/` out of commits.
3. Verify TypeScript (`pnpm tsc --noEmit`) and Python syntax before opening a pull request.

---

## License

No `LICENSE` file is currently present in this repository. All rights reserved by the repository author unless a license is explicitly added.
