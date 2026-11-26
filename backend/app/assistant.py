from collections import Counter
import re
from sqlalchemy import select
from sqlalchemy.orm import Session
from .models import Assessment, Checkpoint, Classroom, Response, Student, Teacher
from .schemas import AssistantAnswer


class ReadOnlyToolRegistry:
    """The assistant can call only these parameterized ORM queries; it never creates SQL from speech."""

    def students_needing_help(self, db: Session, teacher: Teacher, classroom_id: str | None = None, topic: str | None = None) -> AssistantAnswer:
        query = select(Student).join(Classroom).where(Classroom.teacher_id == teacher.id)
        if classroom_id:
            query = query.where(Classroom.id == classroom_id)
        students = db.scalars(query).all()
        names = []
        for student in students:
            resp_query = select(Response).join(Checkpoint).where(Response.student_id == student.id)
            if topic:
                resp_query = resp_query.where(Checkpoint.question.ilike(f"%{topic}%") | Response.transcript.ilike(f"%{topic}%"))
            latest_resp = db.scalar(resp_query.order_by(Response.created_at.desc()))
            if latest_resp and latest_resp.assessment:
                latest = latest_resp.assessment
                if latest.needs_teacher_help or latest.understanding_level == "needs_support" or (topic and latest.understanding_level == "partial"):
                    names.append(student.pseudonym)
        
        topic_phrase = f" with {topic}" if topic else ""
        if not names:
            answer = f"No students currently need help{topic_phrase}."
        else:
            answer = f"{len(names)} student{'s' if len(names) != 1 else ''} need support{topic_phrase}: {', '.join(sorted(names))}."
        return AssistantAnswer(answer=answer, tool="students_needing_help", student_labels=sorted(names))

    def class_summary(self, db: Session, teacher: Teacher, classroom_id: str | None = None, class_name: str | None = None) -> AssistantAnswer:
        query = select(Assessment).join(Response).join(Checkpoint).join(Classroom).where(Classroom.teacher_id == teacher.id)
        if classroom_id:
            query = query.where(Classroom.id == classroom_id)
        results = db.scalars(query).all()
        totals = Counter(item.understanding_level for item in results)
        total_resp = len(results)
        prefix = f"In {class_name}, " if class_name else ""
        if total_resp == 0:
            answer = f"{prefix}there are no student responses recorded yet."
        else:
            answer = (
                f"{prefix}from {total_resp} student response{'s' if total_resp != 1 else ''}: "
                f"{totals['understood']} understood the concept, "
                f"{totals['partial']} partly understood, and "
                f"{totals['needs_support']} need support."
            )
        return AssistantAnswer(answer=answer, tool="class_summary")

    def top_misconceptions(self, db: Session, teacher: Teacher, classroom_id: str | None = None, read_aloud_format: bool = False, limit: int = 3) -> AssistantAnswer:
        query = select(Assessment.misconception).join(Response).join(Checkpoint).join(Classroom).where(
            Classroom.teacher_id == teacher.id, Assessment.misconception.is_not(None)
        )
        if classroom_id:
            query = query.where(Classroom.id == classroom_id)
        
        misconceptions = [m for m in db.scalars(query).all() if m and m.strip()]
        common = Counter(misconceptions).most_common(limit)
        if not common:
            return AssistantAnswer(answer="I do not have any recorded misconceptions yet.", tool="top_misconceptions")

        if limit == 1 or len(common) == 1:
            idea, count = common[0]
            answer = f"The biggest misconception is: {idea} (held by {count} student{'s' if count != 1 else ''})."
            return AssistantAnswer(answer=answer, tool="top_misconceptions")

        if read_aloud_format or "read" in (misconceptions[0] if misconceptions else ""):
            ordinals = ["First", "Second", "Third", "Fourth", "Fifth"]
            parts = [f"{ordinals[i]}: {idea} ({count} students)" for i, (idea, count) in enumerate(common)]
            answer = f"Here are the top {len(common)} misconceptions. " + ". ".join(parts) + "."
        else:
            parts = [f"{idea} ({count})" for idea, count in common]
            answer = "The biggest misconceptions are: " + "; ".join(parts) + "."
        return AssistantAnswer(answer=answer, tool="top_misconceptions")


def answer_teacher_question(db: Session, teacher: Teacher, question: str, classroom_id: str | None = None) -> AssistantAnswer:
    text = question.lower().strip()
    tools = ReadOnlyToolRegistry()

    # Detect specific classroom mention in question, e.g. "Class 8 A"
    target_class_id = classroom_id
    target_class_name = None
    teacher_classes = db.scalars(select(Classroom).where(Classroom.teacher_id == teacher.id)).all()
    for c in teacher_classes:
        if c.name.lower() in text or re.search(r"\b" + re.escape(c.name.lower()) + r"\b", text):
            target_class_id = c.id
            target_class_name = c.name
            break

    # Topic-specific help questions, e.g. "Who needs help with fractions?"
    for topic in ["fraction", "photosynthesis", "sunlight", "matter", "leaves"]:
        if topic in text and any(w in text for w in ("help", "support", "struggl", "confus")):
            return tools.students_needing_help(db, teacher, target_class_id, topic=topic)

    # Reading top misconceptions aloud
    if any(phrase in text for phrase in ("read the", "read three", "tell me three", "what are the three")):
        return tools.top_misconceptions(db, teacher, target_class_id, read_aloud_format=True, limit=3)

    if any(phrase in text for phrase in ("biggest misconception", "main misconception", "top misconception")):
        return tools.top_misconceptions(db, teacher, target_class_id, limit=1)

    if any(word in text for word in ("misconception", "misunderstanding", "wrong idea")):
        return tools.top_misconceptions(db, teacher, target_class_id, limit=3)

    if any(word in text for word in ("need help", "needs help", "support", "confused", "struggling")):
        return tools.students_needing_help(db, teacher, target_class_id)

    if any(word in text for word in ("how did", "summary", "today", "class do", "overview", "report")):
        return tools.class_summary(db, teacher, target_class_id, class_name=target_class_name)

    return AssistantAnswer(
        answer="I can summarize the class, list students needing help (including specific topics like fractions), or read the top misconceptions.",
        tool=None
    )
