FROM python:3.13-slim AS runtime
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
RUN addgroup --system classpulse && adduser --system --ingroup classpulse classpulse
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY --chown=classpulse:classpulse . .
USER classpulse
EXPOSE 8000
CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
