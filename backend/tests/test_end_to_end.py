from .conftest import create_class, register


def test_teacher_student_checkpoint_assistant_override_and_deletion(client):
    teacher = register(client)
    classroom = create_class(client, teacher)
    checkpoint = client.post(f"/api/classes/{classroom['id']}/checkpoints", headers=teacher, json={"question": "Why do fraction parts need the same size before adding?", "language": "en-IN"})
    assert checkpoint.status_code == 201, checkpoint.text

    joined = client.post("/api/student/join", json={"class_code": classroom["code"], "pseudonym": "Blue Kite", "consent": True})
    assert joined.status_code == 200
    csrf = joined.json()["csrf_token"]
    session = joined.cookies.get("classpulse_student_session")
    student = {"X-CSRF-Token": csrf, "Cookie": f"classpulse_student_session={session}; classpulse_csrf={csrf}"}
    submitted = client.post("/api/student/responses", headers=student, json={"checkpoint_id": checkpoint.json()["id"], "transcript": "We cannot add pieces of different sizes; we make equal parts first.", "language": "en-IN", "input_method": "speech"})
    assert submitted.status_code == 201, submitted.text
    response_data = submitted.json()

    dashboard = client.get(f"/api/classes/{classroom['id']}/dashboard", headers=teacher)
    assert dashboard.status_code == 200
    assert dashboard.json()["responses"] == 1
    assert dashboard.json()["students"][0]["pseudonym"] == "Blue Kite"

    answer = client.post("/api/assistant/query", headers=teacher, json={"question": "How did the class do today?"})
    assert answer.status_code == 200
    assert answer.json()["tool"] == "class_summary"

    report = client.get(f"/api/classes/{classroom['id']}/report.pdf", headers=teacher)
    assert report.status_code == 200
    assert report.content.startswith(b"%PDF-1.4")

    override = {key: value for key, value in response_data["assessment"].items() if key not in {"id", "response_id", "is_override", "override_note"}}
    override["override_note"] = "Teacher reviewed the spoken explanation."
    revised = client.patch(f"/api/responses/{response_data['id']}/assessment", headers=teacher, json=override)
    assert revised.status_code == 200, revised.text
    assert revised.json()["is_override"] is True

    removed = client.delete(f"/api/classes/{classroom['id']}/students/{joined.json()['student_id']}", headers=teacher)
    assert removed.status_code == 204
    empty = client.get(f"/api/classes/{classroom['id']}/dashboard", headers=teacher)
    assert empty.json()["responses"] == 0
