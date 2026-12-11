import os
from typing import Literal

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from openai import APIConnectionError, APIStatusError, AsyncOpenAI, AuthenticationError, RateLimitError
from pydantic import BaseModel, Field


app = FastAPI(title="HR Recruitment AI Assistant")

frontend_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=20)


MAX_AUDIO_BYTES = 25 * 1024 * 1024
ALLOWED_AUDIO_TYPES = {
    "audio/mp4",
    "audio/mpeg",
    "audio/mpga",
    "audio/wav",
    "audio/webm",
    "audio/x-wav",
}


@app.get("/api/health")
def health() -> dict[str, bool | str]:
    return {
        "status": "ok",
        "providerConfigured": bool(os.getenv("OPENAI_API_KEY", "").strip()),
    }


@app.post("/api/assistant")
async def answer_question(request: ChatRequest) -> dict[str, str]:
    if request.messages[-1].role != "user":
        raise HTTPException(status_code=422, detail="The last message must be a user question.")

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="AI is not configured. Set OPENAI_API_KEY in the backend environment.",
        )

    instructions = (
        "You are an AI assistant for HR recruitment staff. Answer questions clearly and concisely. "
        "You are not connected to the platform's candidate or job database; never claim you inspected "
        "or changed records, and do not invent candidate facts. Do not make hiring decisions or infer "
        "protected characteristics. Give neutral, job-related guidance and recommend human review "
        "for employment decisions."
    )
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
    messages = [{"role": "system", "content": instructions}]
    messages.extend(message.model_dump() for message in request.messages)

    try:
        async with AsyncOpenAI(api_key=api_key) as client:
            completion = await client.chat.completions.create(
                model=model,
                messages=messages,
                max_tokens=600,
            )
    except RateLimitError as error:
        raise HTTPException(
            status_code=429,
            detail="The AI provider rate limit or usage quota was reached. Try again later.",
        ) from error
    except AuthenticationError as error:
        raise HTTPException(
            status_code=503,
            detail="The AI provider rejected its credentials. Check the backend configuration.",
        ) from error
    except APIConnectionError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to the AI provider. Check the backend network and retry.",
        ) from error
    except APIStatusError as error:
        raise HTTPException(
            status_code=502,
            detail=f"The AI provider request failed (HTTP {error.status_code}).",
        ) from error

    reply = completion.choices[0].message.content if completion.choices else None
    if not reply or not reply.strip():
        raise HTTPException(status_code=502, detail="The AI provider returned an empty response.")
    return {"reply": reply.strip()}


@app.post("/api/transcribe")
async def transcribe_candidate_audio(file: UploadFile = File(...)) -> dict[str, str]:
    content_type = (file.content_type or "").split(";", maxsplit=1)[0].lower()
    if content_type not in ALLOWED_AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="Unsupported audio format. Record audio as WebM, MP4, WAV, or MP3.")

    audio = await file.read(MAX_AUDIO_BYTES + 1)
    await file.close()
    if not audio:
        raise HTTPException(status_code=422, detail="The audio recording is empty.")
    if len(audio) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio recordings must be 25 MB or smaller.")

    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="AI transcription is not configured. Set OPENAI_API_KEY in the backend environment.",
        )

    try:
        async with AsyncOpenAI(api_key=api_key) as client:
            transcription = await client.audio.transcriptions.create(
                model=os.getenv("OPENAI_TRANSCRIPTION_MODEL", "").strip() or "gpt-4o-mini-transcribe",
                file=(file.filename or "candidate-answer.webm", audio, content_type),
            )
    except RateLimitError as error:
        raise HTTPException(
            status_code=429,
            detail="The AI provider rate limit or usage quota was reached. Try again later.",
        ) from error
    except AuthenticationError as error:
        raise HTTPException(
            status_code=503,
            detail="The AI provider rejected its credentials. Check the backend configuration.",
        ) from error
    except APIConnectionError as error:
        raise HTTPException(
            status_code=502,
            detail="Could not connect to the AI provider. Check the backend network and retry.",
        ) from error
    except APIStatusError as error:
        raise HTTPException(
            status_code=502,
            detail=f"The AI provider request failed (HTTP {error.status_code}).",
        ) from error

    transcript = transcription.text.strip() if transcription.text else ""
    if not transcript:
        raise HTTPException(status_code=502, detail="The AI provider returned an empty transcript.")
    return {"transcript": transcript}
