import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import httpx

from backend import main


class FakeCompletions:
    async def create(self, **kwargs):
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content="Use a structured interview scorecard."))]
        )


class FakeOpenAIClient:
    def __init__(self, *, api_key: str):
        self.api_key = api_key
        self.chat = SimpleNamespace(completions=FakeCompletions())

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_value, traceback):
        return None


class FakeTranscriptions:
    async def create(self, **kwargs):
        return SimpleNamespace(text="I have five years of relevant experience.")


class FakeTranscriptionClient:
    def __init__(self, *, api_key: str):
        self.api_key = api_key
        self.audio = SimpleNamespace(transcriptions=FakeTranscriptions())

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_value, traceback):
        return None


class AssistantEndpointTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        transport = httpx.ASGITransport(app=main.app)
        self.client = httpx.AsyncClient(transport=transport, base_url="http://test")

    async def asyncTearDown(self):
        await self.client.aclose()

    async def test_requires_server_side_api_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}):
            response = await self.client.post(
                "/api/assistant",
                json={"messages": [{"role": "user", "content": "How do I screen fairly?"}]},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("OPENAI_API_KEY", response.json()["detail"])

    async def test_returns_ai_reply_without_exposing_provider_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-key"}), patch.object(
            main, "AsyncOpenAI", FakeOpenAIClient
        ):
            response = await self.client.post(
                "/api/assistant",
                json={"messages": [{"role": "user", "content": "How do I screen fairly?"}]},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"reply": "Use a structured interview scorecard."})
        self.assertNotIn("test-key", response.text)

    async def test_requires_last_message_to_be_from_user(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-key"}):
            response = await self.client.post(
                "/api/assistant",
                json={"messages": [{"role": "assistant", "content": "Hello."}]},
            )

        self.assertEqual(response.status_code, 422)

    async def test_transcription_requires_server_side_api_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": ""}):
            response = await self.client.post(
                "/api/transcribe",
                files={"file": ("candidate.webm", b"audio", "audio/webm")},
            )

        self.assertEqual(response.status_code, 503)
        self.assertIn("OPENAI_API_KEY", response.json()["detail"])

    async def test_transcribes_audio_without_exposing_provider_key(self):
        with patch.dict(os.environ, {"OPENAI_API_KEY": "test-key"}), patch.object(
            main, "AsyncOpenAI", FakeTranscriptionClient
        ):
            response = await self.client.post(
                "/api/transcribe",
                files={"file": ("candidate.webm", b"audio", "audio/webm")},
            )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"transcript": "I have five years of relevant experience."})
        self.assertNotIn("test-key", response.text)

    async def test_rejects_non_audio_uploads(self):
        response = await self.client.post(
            "/api/transcribe",
            files={"file": ("candidate.txt", b"not audio", "text/plain")},
        )

        self.assertEqual(response.status_code, 415)

    async def test_rejects_audio_larger_than_configured_limit(self):
        with patch.object(main, "MAX_AUDIO_BYTES", 4):
            response = await self.client.post(
                "/api/transcribe",
                files={"file": ("candidate.webm", b"12345", "audio/webm")},
            )

        self.assertEqual(response.status_code, 413)


if __name__ == "__main__":
    unittest.main()
