import logging
import os
import time
from datetime import datetime
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel, Field, field_validator


load_dotenv()

MAX_PROMPT_LENGTH = 2000
MAX_RETRIES = 3
MODEL = "gemini-3.8-flash"
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
RESPONSES_FILE = Path(__file__).with_name("responses.md")
SYSTEM_INSTRUCTION_FILE = Path(__file__).with_name("system_instruction.md")
logger = logging.getLogger(__name__)

app = FastAPI(title="Relay Telecom Support API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_PROMPT_LENGTH)
    previous_interaction_id: str | None = None

    @field_validator("message")
    @classmethod
    def require_nonempty_message(cls, message: str) -> str:
        message = message.strip()
        if not message:
            raise ValueError("Message cannot be blank.")
        return message


class ChatResponse(BaseModel):
    reply: str
    interaction_id: str


def load_system_instruction() -> str:
    return SYSTEM_INSTRUCTION_FILE.read_text(encoding="utf-8").strip()


def append_response(prompt: str, response: str) -> None:
    timestamp = datetime.now().astimezone().isoformat(timespec="seconds")
    with RESPONSES_FILE.open("a", encoding="utf-8") as file:
        file.write(
            f"## {timestamp}\n\n"
            f"**You:** {prompt}\n\n"
            f"**Gemini:**\n\n{response}\n\n"
        )


def send_message_with_retry(
    client: genai.Client, prompt: str, previous_interaction_id: str | None
) -> Any:
    for attempt in range(MAX_RETRIES):
        try:
            if previous_interaction_id:
                return client.interactions.create(
                    model=MODEL,
                    input=prompt,
                    previous_interaction_id=previous_interaction_id,
                )
            else:
                return client.interactions.create(
                    model=MODEL,
                    input=prompt,
                    system_instruction=load_system_instruction(),
                )
        except Exception as error:
            error_text = str(error).lower()
            is_temporary = "503" in error_text or "unavailable" in error_text
            if not is_temporary or attempt == MAX_RETRIES - 1:
                raise

            delay = 2**attempt
            logger.warning(
                "Gemini temporarily unavailable; retrying in %s seconds (%s/%s).",
                delay,
                attempt + 1,
                MAX_RETRIES - 1,
            )
            time.sleep(delay)

    raise RuntimeError("Gemini request failed after all retries.")


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/api/chat", response_model=ChatResponse)
def chat(request: ChatRequest) -> ChatResponse:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="Gemini API is not configured. Set GEMINI_API_KEY on the backend.",
        )

    try:
        response = send_message_with_retry(
            genai.Client(api_key=api_key),
            request.message,
            request.previous_interaction_id,
        )
    except Exception as error:
        logger.exception("Gemini request failed.")
        raise HTTPException(
            status_code=502,
            detail="Gemini could not process the request. Please try again.",
        ) from error

    reply = response.output_text or "I could not generate a response."
    try:
        append_response(request.message, reply)
    except OSError:
        logger.exception("Could not save the Gemini conversation to responses.md.")

    return ChatResponse(reply=reply, interaction_id=response.id)
