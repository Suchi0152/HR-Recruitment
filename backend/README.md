# HR Recruitment AI Assistant

The assistant uses the OpenAI API through a local FastAPI backend. The API key must stay in the backend environment; do not put it in React code or commit it.

## Run locally (Windows PowerShell)

From the project root, open one terminal and run:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
$env:OPENAI_API_KEY = "your-api-key"
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal, start the frontend with `npm run dev`. Vite proxies `/api` requests to the local FastAPI server.

`OPENAI_MODEL` optionally selects a different chat model. `OPENAI_TRANSCRIPTION_MODEL` optionally selects a different audio transcription model. `FRONTEND_ORIGINS` optionally overrides the allowed frontend origins as a comma-separated list.

Questions entered in the assistant are sent to OpenAI. Avoid entering sensitive candidate information. The chat transcript is saved in this browser only. The local demo backend has no user authentication or rate limiting and should not be exposed publicly.

In AI screening or a phone interview, the browser speech option remains available. The **Record for AI transcription** fallback records audio only after the HR user confirms candidate consent, then sends it through this backend to OpenAI. The app does not save the audio; the resulting transcript is kept with the interview in this browser. Uploads are limited to 25 MB. Configure `OPENAI_API_KEY` before using this fallback.

The HR Team chat answers common interview, candidate, and job count questions from the current browser data. Other HR questions use this OpenAI backend.

Run the backend tests with `backend\.venv\Scripts\python.exe -m unittest backend.test_main`.
