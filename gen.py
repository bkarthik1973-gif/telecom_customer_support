import os
import time
from datetime import datetime
from pathlib import Path

from dotenv import load_dotenv
from google import genai


load_dotenv()

MAX_PROMPT_LENGTH = 2000
MAX_RETRIES = 3
MODEL = "gemini-3.8-flash"
RESPONSES_FILE = Path(__file__).with_name("responses.md")
SYSTEM_INSTRUCTION_FILE = Path(__file__).with_name("system_instruction.md")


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


def send_message_with_retry(client, prompt: str, previous_interaction_id: str | None):
    for attempt in range(MAX_RETRIES):
        try:
            request = {
                "model": MODEL,
                "input": prompt,
            }
            if previous_interaction_id:
                request["previous_interaction_id"] = previous_interaction_id
            else:
                request["system_instruction"] = load_system_instruction()
            return client.interactions.create(**request)
        except Exception as error:
            error_text = str(error).lower()
            is_temporary = "503" in error_text or "unavailable" in error_text
            if not is_temporary or attempt == MAX_RETRIES - 1:
                raise

            delay = 2**attempt
            print(
                f"Gemini is temporarily busy. Retrying in {delay} seconds "
                f"({attempt + 1}/{MAX_RETRIES - 1})..."
            )
            time.sleep(delay)


def main() -> None:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise RuntimeError(
            "Set the GEMINI_API_KEY environment variable before running this script."
        )

    client = genai.Client(api_key=api_key)
    previous_interaction_id = None

    print("Gemini chat started. Type 'exit' or 'quit' to end.")
    while True:
        try:
            prompt = input("\nYou: ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nChat ended.")
            break

        if not prompt:
            continue
        if prompt.lower() in {"exit", "quit"}:
            print("Chat ended.")
            break
        if len(prompt) > MAX_PROMPT_LENGTH:
            print(
                f"Gemini: Please keep your message under {MAX_PROMPT_LENGTH} characters."
            )
            continue

        try:
            response = send_message_with_retry(
                client, prompt, previous_interaction_id
            )
        except Exception as error:
            print(f"Gemini request failed: {error}")
            continue

        previous_interaction_id = response.id
        response_text = response.output_text or "I could not generate a response."
        append_response(prompt, response_text)
        print(f"Gemini: {response_text}")


if __name__ == "__main__":
    main()


