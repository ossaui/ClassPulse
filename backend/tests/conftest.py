import os
os.environ["DATABASE_URL"] = "sqlite:///./test-placeholder.db"
os.environ["JWT_SECRET"] = "test-secret-only"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.config import Settings
from app.db import Base, get_db
from app.main import create_app


@pytest.fixture()
def client():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)

    def override_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app = create_app(Settings(database_url="sqlite://", jwt_secret="test-secret-only", cors_origins="http://testserver"))
    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client
    Base.metadata.drop_all(engine)


def register(client, email="teacher@example.com"):
    response = client.post("/api/auth/register", json={"email": email, "password": "secure-password-123"})
    assert response.status_code == 201, response.text
    csrf = response.json()["csrf_token"]
    session = response.cookies.get("classpulse_teacher_session")
    return {"X-CSRF-Token": csrf, "Cookie": f"classpulse_teacher_session={session}; classpulse_csrf={csrf}"}


def create_class(client, headers, name="Class 8 A"):
    response = client.post("/api/classes", headers=headers, json={"name": name, "guardian_consent": True, "retain_audio": False})
    assert response.status_code == 201, response.text
    return response.json()
