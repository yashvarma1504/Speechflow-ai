
import os

from google import genai
from google.genai import types

# Ensure backend/.env is loaded
from app.config import BASE_DIR

MODEL_NAME = "gemini-3.5-transcribe-live"

API_KEY = os.getenv("GOOGLE_API_KEY")

if not API_KEY:
    raise ValueError("GOOGLE_API_KEY is missing from backend/.env")

client = genai.Client(
    api_key=API_KEY,
    http_options={"api_version": "v1beta"}
)

# Map frontend language names to BCP-47 language codes.
# English is included as a hint for Indian mixed-language speech.
LANGUAGE_CODES = {
    "English": ["en-IN"],
    "Hindi": ["hi-IN", "en-IN"],
    "Marathi": ["mr-IN", "en-IN"],
    "Gujarati": ["gu-IN", "en-IN"],
    "Spanish": ["es-ES"],
}

def build_transcription_config(language: str):
    language_codes = LANGUAGE_CODES.get(
        language,
        []
    )

    return types.LiveConnectConfig(
        response_modalities=["TEXT"],
        input_audio_transcription=types.AudioTranscriptionConfig(
            language_codes=language_codes
        )
    )
