from uuid import uuid4

from .conftest import create_class, register


def test_lightning_checkpoint_history_retries_and_teachback(client):
    teacher = register(client)
    classroom = create_class(client, teacher)
    base = f"/api/classes/{classroom['id']}"
    prompt = "Ask my class why we see lightning before we hear thunder."
    draft = client.post(f"{base}/checkpoints/from-voice", headers=teacher, json={"teacher_prompt": prompt})
    assert draft.status_code == 200, draft.text
    assert draft.json()["topic"] == "Light and Sound"

    def publish(question):
        result = client.post(f"{base}/checkpoints", headers=teacher, json={"question": question})
        assert result.status_code == 201, result.text
        return result.json()["id"]

    def results(checkpoint_id):
        response = client.get(f"{base}/dashboard", headers=teacher, params={"checkpoint_id": checkpoint_id})
        assert response.status_code == 200
        return response.json()

    first = publish(draft.json()["question"])
    joined = client.post("/api/student/join", json={
        "class_code": classroom["code"], "pseudonym": "Blue Kite", "consent": True,
    })
    assert joined.status_code == 200
    csrf = joined.json()["csrf_token"]
    student = {"X-CSRF-Token": csrf, "Cookie": f"classpulse_student_session={joined.cookies['classpulse_student_session']}; classpulse_csrf={csrf}"}
    assert results(first)["responses"] == 0
    assert client.get("/api/classes").status_code == 200
    assert client.get("/api/student/current-checkpoint").json()["id"] == first

    answer = {"checkpoint_id": first, "submission_id": str(uuid4()), "transcript": "Because sound travels faster than light."}
    response = client.post("/api/student/responses", headers={"X-CSRF-Token": csrf}, json=answer)
    assert response.status_code == 201, response.text
    response_id = response.json()["id"]
    retry = client.post("/api/student/responses", headers=student, json=answer)
    assert retry.status_code == 201 and retry.json()["id"] == response_id
    assessed = client.get(base + "/dashboard", params={"checkpoint_id": first}).json()
    assert assessed["responses"] == assessed["students"][0]["response_count"] == 1
    assert assessed["misconceptions"][0]["count"] == 1
    assert assessed["students"][0]["understanding_level"] == "needs_support"

    content = client.get("/api/teachback", params={"topic": draft.json()["question"]})
    assert "firework" in content.json()["scenario_question"]
    followup = client.post(f"/api/student/responses/{response_id}/teachback", headers=student, json={
        "transcript": "The flash comes first because light travels faster than sound."
    })
    assert followup.status_code == 200, followup.text
    assert followup.json()["resolution_status"] == "resolved"

    second = publish("Why do fraction pieces need to be the same size?")
    empty = results(second)
    assert empty["responses"] == 0 and empty["students"][0]["transcript"] is None
    assert client.get("/api/student/current-checkpoint", headers=student).json()["id"] == second
    history = results(first)
    assert history["responses"] == 1
    assert history["students"][0]["response_count"] == 2
    assert history["students"][0]["latest_input_method"] == "teachback"
    assert history["students"][0]["first_transcript"] == answer["transcript"]


def test_light_and_sound_rubric_marks_partial_and_uncertain_answers():
    from app.assessment import rules_assessment

    question = "Why do we see lightning before we hear thunder?"
    partial = rules_assessment(question, "We see lightning first.")
    assert partial.understanding_level == "partial"
    assert partial.misconception is None
    ambiguous = rules_assessment(question, "Maybe sound travels faster than light.")
    assert ambiguous.needs_teacher_help
    assert ambiguous.misconception is None
