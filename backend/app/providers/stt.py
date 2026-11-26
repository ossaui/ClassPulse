from dataclasses import dataclass
import httpx
from ..config import Settings


LANGUAGE_FALLBACKS = {
    "en-IN": "en",
    "hi-IN": "hi",
    "mr-IN": "mr",
    # Most managed STT services do not offer reliable Konkani yet. Hindi is the disclosed fallback.
    "kok-IN": "hi",
}


class TranscriptionUnavailable(Exception):
    pass


@dataclass
class Transcription:
    transcript: str
    language_used: str
    fallback_used: bool
    provider: str


class SpeechToTextProvider:
    async def transcribe(self, audio: bytes, content_type: str, language: str) -> Transcription:
        raise NotImplementedError


class UnavailableSpeechProvider(SpeechToTextProvider):
    async def transcribe(self, audio: bytes, content_type: str, language: str) -> Transcription:
        raise TranscriptionUnavailable("Voice transcription is not configured. You can edit or type your answer instead.")


class DeepgramSpeechProvider(SpeechToTextProvider):
    """Deepgram's REST API is used only from the server; browser clients never receive its key."""

    def __init__(self, api_key: str, timeout_seconds: float = 15):
        self.api_key = api_key
        self.timeout_seconds = timeout_seconds

    async def transcribe(self, audio: bytes, content_type: str, language: str) -> Transcription:
        actual_language = LANGUAGE_FALLBACKS.get(language, "en")
        params = {"model": "nova-3", "language": actual_language, "smart_format": "true"}
        headers = {"Authorization": f"Token {self.api_key}", "Content-Type": content_type}
        try:
            async with httpx.AsyncClient(timeout=self.timeout_seconds) as client:
                response = await client.post("https://api.deepgram.com/v1/listen", params=params, headers=headers, content=audio)
                response.raise_for_status()
            transcript = response.json()["results"]["channels"][0]["alternatives"][0]["transcript"].strip()
        except (httpx.HTTPError, KeyError, IndexError, TypeError, ValueError) as exc:
            raise TranscriptionUnavailable("We could not transcribe that recording. Please try again or type your answer.") from exc
        if not transcript:
            raise TranscriptionUnavailable("We could not hear speech in that recording. Please try again or type your answer.")
        return Transcription(transcript, language, language == "kok-IN", "deepgram-nova-3")


def make_stt_provider(settings: Settings) -> SpeechToTextProvider:
    if settings.stt_provider.lower() == "deepgram" and settings.deepgram_api_key:
        return DeepgramSpeechProvider(settings.deepgram_api_key)
    return UnavailableSpeechProvider()
