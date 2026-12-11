# HR Recruitment

An HR recruitment dashboard prototype built with React, TypeScript, and Vite. It includes candidate and job management, interview scheduling and screening rooms, hiring reports, HR chat, and an optional AI assistant.

**Live demo:** [HR Recruitment](https://suchi0152.github.io/HR-Recruitment/)

The public demo hosts the frontend only. AI assistant and OpenAI transcription requests require the optional FastAPI backend to be running and configured separately.

## Run the frontend

Requirements: Node.js and npm.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. To create a production build, run `npm run build`.

## Optional AI backend

The AI assistant and OpenAI audio transcription fallback use the FastAPI backend. Configure the API key only in the backend environment; never put it in frontend code or commit it.

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
$env:OPENAI_API_KEY = "your-api-key"
backend\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

In another terminal, run the frontend with `npm run dev`. Vite forwards `/api` requests to the backend. See [backend/README.md](backend/README.md) for details and tests.

Audio is sent to OpenAI for transcription only when an HR user selects that option and confirms candidate consent. Raw audio is not stored by this app.

## Prototype data

Candidate, job, interview, and chat data is stored in the browser's local storage. It is not shared across users or backed by a database. The project has no authentication or production access controls; do not expose the demo backend publicly.
