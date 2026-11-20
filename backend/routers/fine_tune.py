import uuid
import pathlib
from fastapi import APIRouter, BackgroundTasks, HTTPException
from fastapi.responses import JSONResponse

PROJECT_ROOT = pathlib.Path(__file__).resolve().parents[2]
CANDIDATE_TASKS_DIR = PROJECT_ROOT / "backend" / "tasks" / "fine_tune"
CANDIDATE_TASKS_DIR.mkdir(parents=True, exist_ok=True)

router = APIRouter()

@router.post("/fine_tune")
async def launch_fine_tune(background: BackgroundTasks):
    """Trigger a fine‑tuning run in the background.
    Returns a unique task identifier which can be polled via ``GET /fine_tune/{task_id}``.
    """
    task_id = str(uuid.uuid4())
    # Schedule the long‑running task
    background.add_task(run_fine_tune_task, task_id)
    return JSONResponse(content={"task_id": task_id, "status": "RUNNING"})

@router.get("/fine_tune/{task_id}")
def get_fine_tune_status(task_id: str):
    """Return the persisted JSON status for a given task.
    The status file is written by the background task and survives server restarts.
    """
    status_path = CANDIDATE_TASKS_DIR / f"{task_id}.json"
    if not status_path.exists():
        raise HTTPException(status_code=404, detail="Task not found")
    try:
        content = status_path.read_text(encoding="utf-8")
        data = json.loads(content)
        return JSONResponse(content=data)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc))

# Import the training helper – placed here to avoid circular imports at import time.
from src.training.fine_tune import run_fine_tune_task

import json
