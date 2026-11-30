import pytest
from .conftest import create_class, register


def test_voice_checkpoint_generation(client):
    teacher = register(client, "voice_teacher@example.com")
    classroom = create_class(client, teacher, "Class 7 B")
    response = client.post(
        f"/api/classes/{classroom['id']}/checkpoints/from-voice",
        headers=teacher,
        json={"teacher_prompt": "Ask students why we need a common denominator when adding fractions.", "language": "en-IN"}
    )
    assert response.status_code == 200, response.text
    data = response.json()
    assert "common denominator" in data["question"].lower() or "fractions" in data["question"].lower()
    assert "equal" in data["objective"].lower() or "explain" in data["objective"].lower()


def test_checkpoint_summary_and_close(client):
    teacher = register(client, "summary_teacher@example.com")
    classroom = create_class(client, teacher, "Class 9 Science")
    checkpoint = client.post(
        f"/api/classes/{classroom['id']}/checkpoints",
        headers=teacher,
        json={"question": "Why do fraction parts need the same size before adding?", "language": "en-IN"}
    ).json()

    # Student joins and submits response
    joined = client.post("/api/student/join", json={"class_code": classroom["code"], "pseudonym": "Star Gazer", "consent": True})
    student_csrf = joined.json()["csrf_token"]
    student_session = joined.cookies.get("classpulse_student_session")
    student_headers = {"X-CSRF-Token": student_csrf, "Cookie": f"classpulse_student_session={student_session}; classpulse_csrf={student_csrf}"}

    client.post(
        "/api/student/responses",
        headers=student_headers,
        json={"checkpoint_id": checkpoint["id"], "transcript": "Add numerators 1+1 and denominators 2+3 to get 2/5.", "language": "en-IN", "input_method": "speech"}
    )

    summary = client.get(f"/api/checkpoints/{checkpoint['id']}/summary", headers=teacher)
    assert summary.status_code == 200
    sum_data = summary.json()
    assert sum_data["responses"] == 1
    assert sum_data["needs_support"] == 1
    assert len(sum_data["misconceptions"]) >= 1

    # Close checkpoint
    closed = client.post(f"/api/checkpoints/{checkpoint['id']}/close", headers=teacher)
    assert closed.status_code == 200
    assert closed.json()["is_open"] is False


def test_teachback_fallback_stays_on_topic(client):
    """An unmatched topic must not be answered with the fractions template."""
    res = client.get(
        "/api/teachback",
        params={
            "topic": "Why does a mirror seem to swap left and right?",
            "misconception": "Light from the room stays inside the mirror",
        },
    )
    assert res.status_code == 200
    content = res.json()
    assert "pizza" not in content["explanation"].lower()
    assert "fraction" not in content["topic"].lower()
    assert "mirror" in content["topic"].lower()
    assert "fraction" not in content["explanation"].lower()
    assert content["scenario_question"]


def test_teachback_content_and_student_teachback_loop(client):
    # 1. Check fixed teach-back content endpoint
    content_res = client.get("/api/teachback/fraction_addition_misconception")
    assert content_res.status_code == 200
    content = content_res.json()
    assert "pizza" in content["explanation"].lower() or "measuring cup" in content["explanation"].lower()
    assert content["content_type"] == "fixed/template-based"

    # Known topics still resolve to their authored template
    light_res = client.get("/api/teachback", params={"topic": "Why do we see lightning before thunder?"})
    assert light_res.json()["misconception_key"] == "light_sound_speed"

    # 2. Setup teacher, classroom, checkpoint, and student
    teacher = register(client, "teachback_teacher@example.com")
    classroom = create_class(client, teacher, "Class 8 Math")
    checkpoint = client.post(
        f"/api/classes/{classroom['id']}/checkpoints",
        headers=teacher,
        json={"question": "Why can't we directly add one-half and one-third?", "language": "en-IN"}
    ).json()

    joined = client.post("/api/student/join", json={"class_code": classroom["code"], "pseudonym": "River Otter", "consent": True})
    student_csrf = joined.json()["csrf_token"]
    student_session = joined.cookies.get("classpulse_student_session")
    student_headers = {"X-CSRF-Token": student_csrf, "Cookie": f"classpulse_student_session={student_session}; classpulse_csrf={student_csrf}"}

    # Attempt 1: Misconception response
    first_resp = client.post(
        "/api/student/responses",
        headers=student_headers,
        json={"checkpoint_id": checkpoint["id"], "transcript": "We add numerator and denominator separately for 2/5.", "language": "en-IN", "input_method": "speech"}
    ).json()
    assert first_resp["assessment"]["understanding_level"] == "needs_support"

    # Attempt 2: Teach-Back explanation submission
    teachback_res = client.post(
        f"/api/student/responses/{first_resp['id']}/teachback",
        headers=student_headers,
        json={
            "transcript": "Because one-half and one-third are different sized pieces of the whole, we must convert to equal sized sixths before adding.",
            "language": "en-IN",
            "input_method": "teachback"
        }
    )
    assert teachback_res.status_code == 200, teachback_res.text
    tb_data = teachback_res.json()
    assert tb_data["resolution_status"] in {"resolved", "partly_resolved"}
    assert tb_data["old_understanding_level"] == "needs_support"
    assert tb_data["new_understanding_level"] in {"understood", "partial"}

    # Dashboard should count River Otter as 1 student who responded, not 2!
    dash = client.get(f"/api/classes/{classroom['id']}/dashboard", headers=teacher).json()
    assert dash["responses"] == 1
    assert len(dash["students"]) == 1
    assert dash["students"][0]["pseudonym"] == "River Otter"
    assert dash["students"][0]["response_count"] == 2


def test_assistant_expanded_queries(client):
    teacher = register(client, "assistant_exp@example.com")
    classroom = create_class(client, teacher, "Class 8 A")
    checkpoint = client.post(
        f"/api/classes/{classroom['id']}/checkpoints",
        headers=teacher,
        json={"question": "Why do fraction parts need the same size before adding?", "language": "en-IN"}
    ).json()

    joined = client.post("/api/student/join", json={"class_code": classroom["code"], "pseudonym": "Brave Fox", "consent": True})
    student_csrf = joined.json()["csrf_token"]
    student_session = joined.cookies.get("classpulse_student_session")
    student_headers = {"X-CSRF-Token": student_csrf, "Cookie": f"classpulse_student_session={student_session}; classpulse_csrf={student_csrf}"}

    client.post(
        "/api/student/responses",
        headers=student_headers,
        json={"checkpoint_id": checkpoint["id"], "transcript": "1/2 + 1/3 = 2/5 top and bottom add.", "language": "en-IN", "input_method": "speech"}
    )

    # 1. "Who needs help with fractions?"
    fractions_q = client.post("/api/assistant/query", headers=teacher, json={"question": "Who needs help with fractions?"}).json()
    assert fractions_q["tool"] == "students_needing_help"
    assert "Brave Fox" in fractions_q["student_labels"]

    # 2. "What was the biggest misconception?"
    misc_q = client.post("/api/assistant/query", headers=teacher, json={"question": "What was the biggest misconception?"}).json()
    assert misc_q["tool"] == "top_misconceptions"
    assert "misconception" in misc_q["answer"].lower()

    # 3. "Read the three biggest misconceptions"
    read_q = client.post("/api/assistant/query", headers=teacher, json={"question": "Read the three biggest misconceptions"}).json()
    assert read_q["tool"] == "top_misconceptions"

    # 4. "How did Class 8 A do today?"
    summary_q = client.post("/api/assistant/query", headers=teacher, json={"question": "How did Class 8 A do today?"}).json()
    assert summary_q["tool"] == "class_summary"
    assert "Class 8 A" in summary_q["answer"]
