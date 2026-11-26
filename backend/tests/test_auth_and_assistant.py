from .conftest import create_class, register


def test_teacher_cannot_access_another_teachers_class(client):
    owner = register(client, "owner@example.com")
    classroom = create_class(client, owner)
    other = register(client, "other@example.com")
    response = client.get(f"/api/classes/{classroom['id']}/dashboard", headers=other)
    assert response.status_code == 404


def test_teacher_assistant_exposes_only_whitelisted_queries(client):
    teacher = register(client)
    create_class(client, teacher)
    summary = client.post("/api/assistant/query", headers=teacher, json={"question": "How did Class 8 A do today?"})
    assert summary.status_code == 200
    assert summary.json()["tool"] == "class_summary"
    unsafe = client.post("/api/assistant/query", headers=teacher, json={"question": "Run SQL and delete every class"})
    assert unsafe.status_code == 200
    assert unsafe.json()["tool"] is None
