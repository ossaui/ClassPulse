FROM python:3.13-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN addgroup --system classpulse && adduser --system --ingroup classpulse classpulse
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=classpulse:classpulse . .
RUN chmod +x start.sh
USER classpulse
EXPOSE 8000
# start.sh normalises Render's postgres:// DATABASE_URL, runs Alembic migrations,
# then binds uvicorn to $PORT (Render assigns it) or 8000 locally.
CMD ["sh", "start.sh"]
