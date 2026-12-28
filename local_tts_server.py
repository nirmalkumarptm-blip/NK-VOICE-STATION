"""Local Indic Tiny TTS service for NK Voice Station.
Model: sulabhkatiyar/indic-tiny-tts-tamil (CC BY 4.0).
This server runs only on the user's computer; it is not a hosted API.
"""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse\nfrom starlette.background import BackgroundTask
from pydantic import BaseModel, Field

MODEL_DIR = Path(__file__).parent / ".indic-tiny-tts-tamil"
app = FastAPI(title="NK Voice Station Local Tamil TTS", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://nirmalkumarptm-blip.github.io",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

@app.middleware("http")
async def allow_local_network_access(request, call_next):
    response = await call_next(request)
    if request.headers.get("access-control-request-private-network") == "true":
        response.headers["Access-Control-Allow-Private-Network"] = "true"
    return response


tts = None


class TTSRequest(BaseModel):
    text: str = Field(min_length=1, max_length=3000)
    voice: str = Field(default="male", pattern="^(male|female)$")


@app.on_event("startup")
def load_model() -> None:
    global tts
    try:
        from indic_tiny_tts import TinyTTS
        tts = TinyTTS.from_pretrained(str(MODEL_DIR), device="cpu", threads=2)
    except Exception as exc:
        raise RuntimeError(
            "Could not load Indic Tiny TTS. Run setup-local-tts.bat first. "
            f"Details: {exc}"
        ) from exc


@app.get("/health")
def health():
    return {"status": "ready" if tts is not None else "loading", "model": "Indic Tiny TTS Tamil"}


@app.post("/tts")
def generate_audio(payload: TTSRequest):
    if tts is None:
        raise HTTPException(status_code=503, detail="Tamil model is not loaded yet.")
    if not any("\u0B80" <= char <= "\u0BFF" for char in payload.text):
        raise HTTPException(status_code=400, detail="Please provide Tamil-script text.")
    temp_path = None
    try:
        audio = tts.synthesize(payload.text, voice=payload.voice)
        with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_file:
            temp_path = temp_file.name
        tts.save_wav(audio, temp_path)
        return FileResponse(
            temp_path,
            media_type="audio/wav",
            filename="nk-voice-station-tamil.wav",
            background=BackgroundTask(os.unlink, temp_path),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio generation failed: {exc}") from exc
    finally:
        # FileResponse streams the file after the route returns, so cleanup is
        # intentionally delegated to the OS temporary-file cleanup policy.
        pass


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("local_tts_server:app", host="127.0.0.1", port=8765, reload=False)
