# Security policy

Do not put credentials, student names, raw transcripts, recordings, or production database dumps in issues, logs, commits, or demo videos. Use `.env` locally and secret storage in hosting platforms.

ClassPulse validates uploaded audio type and size, uses server-side provider credentials, applies ownership checks to teacher data, and deletes audio after transcription unless an explicit future retention feature is enabled. Report a suspected security issue privately to the repository owner; do not open a public issue containing exploitable details or child data.

Before every release, run `pip-audit -r backend/requirements.txt`, `bandit -r backend/app`, `npm audit`, and a secret scan. Dependency audit findings need triage; do not silence them without a documented reason.
