# ClassPulse

ClassPulse helps teachers in Indian classrooms hear how students explain a concept. Students speak or type a short explanation, review the transcript, and send it. The teacher sees checkpoint participation, possible misconceptions, and answers to review. ClassPulse is formative and gives no grades.

- **Live app:** https://classpulse11.netlify.app/
- **Live API:** https://classpulse-api-erch.onrender.com/api/health
- **Run it with one command:** `docker compose up`, then open http://localhost:8080
- **No `.env` file and no API keys are required** to start and use the app.

## Start ClassPulse on Windows

### Option 1 · Docker Desktop

1. Install and open Docker Desktop. Wait until the Linux engine is running. Open PowerShell and run the following from the folder where you want to download the project. If you already have the project, open PowerShell in the project folder and start at `docker compose up`.

   ```powershell
   git clone https://github.com/ossaui/ClassPulse.git
   cd ClassPulse
   docker compose up
   ```

2. Leave PowerShell running and open [http://localhost:8080](http://localhost:8080). To check that the backend is ready, open [http://localhost:8080/api/health](http://localhost:8080/api/health) and look for `{"status":"ok"}`.
3. Press **Ctrl+C** to stop the app. Run `docker compose down` to remove the containers and keep the database volume.

The first run downloads images and builds the app. No `.env` file or API keys are required. If Compose reports it cannot connect to the Docker engine, open Docker Desktop and wait for startup before retrying.

### Option 2 · Without Docker

Install Python 3.13 and Node.js 22.12 or later. Open **two PowerShell windows** in the project root.

In the first window, start the backend. Alembic initializes a local SQLite database.

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In the second window, start the frontend from the project root.

```powershell
npm ci
npm run dev
```

Keep both windows running. Open the **Local** URL printed by Vite, normally [http://localhost:5173](http://localhost:5173). Vite forwards `/api` requests to the backend on port 8000. If port 8000 is occupied, stop the process using it before starting the backend. Press **Ctrl+C** in both windows to stop the app.

## Ports, configuration, and API keys

`docker-compose.yml` at the repository root starts the whole app, and only the web
container publishes a host port:

| Service | Port | Reachable from the host |
| --- | --- | --- |
| `web` (nginx + built React app) | `8080` | yes, `8080:8080` — open http://localhost:8080 |
| `api` (FastAPI) | `8000` | no; the web container proxies `/api` to it |
| `db` (PostgreSQL 16) | `5432` | no; private to the Compose network |

Because the browser only ever talks to port 8080, the app opens on its main
screen with no CORS setup, no proxy configuration and no second URL to remember.

**Secrets are optional.** With no `.env` file, Compose supplies local-only
defaults (a throwaway `JWT_SECRET` and a local database password) and the app runs
fully keyless:

- Speech capture uses the browser's Web Speech recognition, so no speech key is
  needed.
- Assessment uses the built-in rule set, so no model key is needed. The rubric
  flags uncertain answers for teacher review instead of inventing a score.
- No feature is blocked by a missing key, so there is no "key not set" dead end.

Optional server-side paths stay off until you provide keys:
`DEEPGRAM_API_KEY` for server transcription and `OPENAI_API_KEY` for structured
assessment. Both fall back to the keyless path when absent, and both incur
provider charges when enabled. Never commit real keys.

**.env.example** lists every setting with placeholder values so a custom setup can
copy it to `.env`. Placeholders such as
`JWT_SECRET=replace-with-a-unique-64-character-random-secret-before-production` are
intentionally non-functional; replace them only in your own untracked `.env`. The
Compose stack does not read a host `.env` for provider keys.

## Round 2 walkthrough

1. Create a teacher account and a fictional classroom such as **Class 8 Science Demo**. The dashboard's replay seed is a separate, optional demonstration using fictional responses.
2. Open **Checkpoints**, tap the microphone, and say “Ask my class why we see lightning before we hear thunder.” Review the generated question. If dictation is unavailable, enter “Why do we see lightning before we hear thunder?” in the question field. Publish the checkpoint and note the class code.
3. Open the same URL in a separate browser profile or private window. Choose **Join as a student**, enter the code, and use a fictional pseudonym such as **Blue Kite**.
4. Tap the student's microphone, say “Because sound travels faster than light”, review the transcript, and submit it. The teacher dashboard requests the selected checkpoint every five seconds and when its tab regains focus. The keyless rubric flags the reversed speed relationship.
5. Read the fixed Teach-Back explanation and answer “A firework bursts far away. What reaches you first, and why?” Say “The flash comes first because light travels faster than sound.” The teacher can open **Responses** to see the first answer and the latest Teach-Back transcript.
6. Publish another checkpoint in the same class. The roster remains visible and the new checkpoint starts with zero responses. Use the dashboard checkpoint selector to revisit the original results.

### Find a submitted answer

After the student sees the submission confirmation, select **Back to Teacher Dashboard**. If asked to sign in, use the teacher account that created the checkpoint. On **Dashboard**, choose the classroom and checkpoint, then open **Responses** and look for the student pseudonym. The dashboard refreshes about every five seconds. If you were signed in before updating ClassPulse and see a sign-in prompt, sign in again once to establish the updated teacher session.

## Microphone, languages, and optional integrations

- Browser speech recognition is the primary microphone path for checkpoint creation, student answers, and Teach-Back. Use a browser exposing Web Speech recognition, allow microphone permission, and use localhost or HTTPS. For phone testing, use an HTTPS origin. A laptop's plain HTTP LAN address is a different origin from localhost.
- Browser availability and recognition quality vary. The browser may contact a speech service and need internet access. English (India) is the default for the featured demo. Hindi and Marathi recognition locales can be selected, and the Konkani option uses a Hindi fallback. The browser path uses one locale at a time. Mixed-language accuracy and automatic language detection are unverified. Review the transcript and retry or edit as needed.
- Wispr Flow can be used as system dictation in a focused editor when installed and signed in. The app uses standard text fields. Browser speech synthesis reads questions aloud where supported.
- The keyless assessment covers a small set of rules, including English phrasings for the lightning checkpoint and existing fractions rules. It flags uncertain lightning answers for teacher review. Teach-Back explanations are fixed templates.
- The optional backend audio path requires a Deepgram key. The optional structured assessment path uses an OpenAI key and falls back to local rules on provider failure. These calls can incur usage charges. See [.env.example](.env.example) for settings for a custom deployment or direct backend startup. The default Compose stack does not pass host provider keys into its containers.

## Deployment

The API and database deploy to Render (see [render.yaml](render.yaml)); the frontend deploys to Netlify (see [netlify.toml](netlify.toml)). The step-by-step guide, including the Netlify API URL and CORS settings, is in [DEPLOY.md](DEPLOY.md).

## Development and tests

The frontend is React with JavaScript/JSX and Vite. The backend uses FastAPI, SQLAlchemy and Alembic, with SQLite available for local development. The application code written for this project lives in `src/` (React UI, speech hook, offline queue, assessment) and `backend/app/` (FastAPI routes, auth, models, rules-based assessment) — roughly 6,000 lines across those two directories, excluding generated files and tests.

```sh
npm ci
npm run test:frontend
```

With the backend environment set up as above, Run `python -m pytest -q` from `backend/` for the backend suite. Run `docker compose config --quiet` from the root to validate the Compose configuration.

See [architecture](docs/ARCHITECTURE.md), [pilot plan](docs/PILOT.md), [evaluation](docs/EVALUATION.md), and the [Round 2 demo script](docs/ClassPulse-Round2-Demo.md).
