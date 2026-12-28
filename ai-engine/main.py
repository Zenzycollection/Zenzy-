from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, HTMLResponse
from pydantic import BaseModel, Field
from pathlib import Path
from threading import Lock
from uuid import uuid4
import torch

from diffusers import WanPipeline
from diffusers.utils import export_to_video

app = FastAPI(title="Zenzy AI Engine")

BASE = Path(__file__).resolve().parent
OUTPUT = BASE / "outputs"
OUTPUT.mkdir(exist_ok=True)

MODEL = "Wan-AI/Wan2.1-T2V-1.3B-Diffusers"

pipe = None
gpu_lock = Lock()


class VideoRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=2000)


@app.get("/", response_class=HTMLResponse)
def studio():
    return (BASE / "studio.html").read_text(
        encoding="utf-8"
    )


@app.get("/health")
def health():
    return {
        "status": "ok",
        "gpu": torch.cuda.is_available()
    }


@app.post("/generate")
def generate(req: VideoRequest):
    global pipe

    if not torch.cuda.is_available():
        raise HTTPException(
            status_code=503,
            detail="CUDA GPU required"
        )

    if not gpu_lock.acquire(blocking=False):
        raise HTTPException(
            status_code=429,
            detail="GPU busy. Try again later."
        )

    try:
        if pipe is None:
            pipe = WanPipeline.from_pretrained(
                MODEL,
                torch_dtype=torch.bfloat16
            )
            pipe.enable_model_cpu_offload()

        with torch.inference_mode():
            frames = pipe(
                prompt=req.prompt,
                height=480,
                width=832,
                num_frames=49,
                num_inference_steps=30,
                guidance_scale=5.0
            ).frames[0]

        filename = f"{uuid4().hex}.mp4"

        export_to_video(
            frames,
            str(OUTPUT / filename),
            fps=16
        )

        return {"url": f"/video/{filename}"}

    finally:
        gpu_lock.release()


@app.get("/video/{filename}")
def video(filename: str):
    if (
        len(filename) != 36
        or not filename.endswith(".mp4")
        or any(c not in "0123456789abcdef"
               for c in filename[:-4])
    ):
        raise HTTPException(status_code=404)

    path = OUTPUT / filename

    if not path.is_file():
        raise HTTPException(status_code=404)

    return FileResponse(path, media_type="video/mp4")
