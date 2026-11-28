# ClassPulse

ClassPulse helps teachers in Indian classrooms hear how students explain a concept. Students speak or type a short explanation, review the transcript, and send it. The teacher sees checkpoint participation, possible misconceptions, and answers to review. ClassPulse is formative and gives no grades.

## Start from a fresh checkout

Install Docker Desktop or Docker Engine with the Compose plugin. From the repository root run:

```sh
docker compose up
```

Open [http://localhost:8080](http://localhost:8080). The web container serves ClassPulse and proxies same-origin `/api` requests to FastAPI. [API health](http://localhost:8080/api/health) returns `{"status":"ok"}`. Compose runs the database migrations on API startup and keeps PostgreSQL data in the named `postgres_data` volume. The default stack uses local development credentials and requires no `.env` or provider keys. Use `docker compose down` to stop it and keep the data.

## Round 2 walkthrough

1. Create a teacher account and a fictional classroom such as **Class 8 Science Demo**. The dashboard's replay seed is a separate, optional demonstration using fictional responses.
2. Open **Checkpoints**, tap the microphone, and say “Ask my class why we see lightning before we hear thunder.” Review the generated question. If dictation is unavailable, enter “Why do we see lightning before we hear thunder?” in the question field. Publish the checkpoint and note the class code.
3. Open the same URL in a separate browser profile or private window. Choose **Join as a student**, enter the code, and use a fictional pseudonym such as **Blue Kite**.
4. Tap the student's microphone, say “Because sound travels faster than light”, review the transcript, and submit it. The teacher dashboard requests the selected checkpoint every five seconds and when its tab regains focus. The keyless rubric flags the reversed speed relationship.
5. Read the fixed Teach-Back explanation and answer “A firework bursts far away. What reaches you first, and why?” Say “The flash comes first because light travels faster than sound.” The teacher can open **Responses** to see the first answer and the latest Teach-Back transcript.
6. Publish another checkpoint in the same class. The roster remains visible and the new checkpoint starts with zero responses. Use the dashboard checkpoint selector to revisit the original results.

## Microphone, languages, and optional integrations

- Browser speech recognition is the primary microphone path for checkpoint creation, student answers, and Teach-Back. Use a browser exposing Web Speech recognition, allow microphone permission, and use localhost or HTTPS. For phone testing, use an HTTPS origin. A laptop's plain HTTP LAN address is a different origin from localhost.
- Browser availability and recognition quality vary. The browser may contact a speech service and need internet access. English (India) is the default for the featured demo. Hindi and Marathi recognition locales can be selected, and the Konkani option uses a Hindi fallback. The browser path uses one locale at a time. Mixed-language accuracy and automatic language detection are unverified. Review the transcript and retry or edit as needed.
- Wispr Flow can be used as system dictation in a focused editor when installed and signed in. The app uses standard text fields. Browser speech synthesis reads questions aloud where supported.
- The keyless assessment covers a small set of rules, including English phrasings for the lightning checkpoint and existing fractions rules. It flags uncertain lightning answers for teacher review. Teach-Back explanations are fixed templates.
- The optional backend audio path requires a Deepgram key. The optional structured assessment path uses an OpenAI key and falls back to local rules on provider failure. These calls can incur usage charges. See [.env.example](.env.example) for settings for a custom deployment or direct backend startup. The default Compose stack does not pass host provider keys into its containers.

## Development and tests

The frontend is React with JavaScript/JSX and Vite. The backend uses FastAPI, SQLAlchemy and Alembic, with SQLite available for local development.

```sh
npm ci
npm run test:frontend
```

From `backend/` with Python 3.13:

```sh
python -m pip install -r requirements.txt
python -m alembic upgrade head
python -m uvicorn app.main:app --port 8000
```

Run `npm run dev` from the repository root for the Vite frontend. Run `python -m pytest -q` from `backend/` for the backend suite. Run `docker compose config --quiet` from the root to validate the Compose configuration.

See [architecture](docs/ARCHITECTURE.md), [pilot plan](docs/PILOT.md), [evaluation](docs/EVALUATION.md), and the [Round 2 demo script](docs/ClassPulse-Round2-Demo.md).
