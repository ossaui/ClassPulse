import csv
import io
import logging
import secrets
import time
from collections import Counter, defaultdict, deque
from datetime import datetime, timedelta, timezone
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, Response as FastAPIResponse, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload
from .assistant import answer_teacher_question
from .assessment import AssessmentService, ClassBudget, rules_assessment
from .config import Settings, get_settings
from .db import get_db
from .models import AIUsage, Assessment, Checkpoint, Classroom, Response, Student, Teacher, Topic
from .providers.stt import TranscriptionUnavailable, make_stt_provider
from .schemas import (
    AssessmentOut, AssessmentOverride, AssistantAnswer, AssistantQuery, CheckpointCreate, CheckpointOut, CheckpointSummaryOut, CheckpointUpdate,
    ClassroomCreate, ClassroomOut, ClassroomUpdate, DashboardOut, DashboardStudent, MetricsOut, MisconceptionCount, ResponseCreate, ResponseOut, ResponseUpdate, TopicUpdate,
    StudentCheckpointOut, StudentJoin, StudentSessionOut, TeacherCredentials, TeachBackContentOut, TeachBackResultOut, TeachBackSubmit, TokenOut,
    VoiceCheckpointCreate, VoiceCheckpointOut,
)
from .security import create_token, current_principal, current_teacher, hash_password, verify_password
from .teachback import build_checkpoint_from_voice, compute_resolution_status, get_teachback_content

logger = logging.getLogger("classpulse")
ALLOWED_AUDIO_TYPES = {"audio/webm", "audio/ogg", "audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp4"}
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class WindowRateLimit:
    def __init__(self, limit: int, seconds: int):
        self.limit, self.seconds = limit, seconds
        self.hits: dict[str, deque[float]] = defaultdict(deque)

    def accept(self, key: str) -> bool:
        now = time.monotonic()
        values = self.hits[key]
        while values and now - values[0] > self.seconds:
            values.popleft()
        if len(values) >= self.limit:
            return False
        values.append(now)
        return True


def class_code() -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(6))


def set_session_cookies(response: FastAPIResponse, subject: str, role: str, settings: Settings) -> str:
    csrf = secrets.token_urlsafe(24)
    token = create_token(subject, role, csrf)
    secure = settings.environment.lower() == "production"
    # SameSite=None is required for cross-site deployments (Netlify frontend → Render API).
    # Browsers reject SameSite=None without Secure, so production must be served over HTTPS.
    samesite = settings.session_cookie_samesite
    if samesite == "none" and not secure:
        samesite = "lax"
    response.set_cookie(f"classpulse_{role}_session", token, httponly=True, secure=secure, samesite=samesite, max_age=settings.jwt_expiry_minutes * 60, path="/")
    response.set_cookie(f"classpulse_{role}_csrf", csrf, httponly=False, secure=secure, samesite=samesite, max_age=settings.jwt_expiry_minutes * 60, path="/")
    return csrf


def owned_class(db: Session, teacher: Teacher, classroom_id: str) -> Classroom:
    classroom = db.scalar(select(Classroom).where(Classroom.id == classroom_id, Classroom.teacher_id == teacher.id))
    if not classroom:
        raise HTTPException(status_code=404, detail="That class was not found.")
    return classroom


def checkpoint_out(checkpoint: Checkpoint) -> CheckpointOut:
    return CheckpointOut.model_validate(checkpoint)


def assessment_out(assessment: Assessment | None) -> AssessmentOut | None:
    return AssessmentOut.model_validate(assessment) if assessment else None


def response_out(response: Response) -> ResponseOut:
    return ResponseOut(
        id=response.id, checkpoint_id=response.checkpoint_id, student_id=response.student_id,
        transcript=response.transcript, language=response.language, input_method=response.input_method,
        created_at=response.created_at, assessment=assessment_out(response.assessment),
    )


def simple_pdf(lines: list[str]) -> bytes:
    """Small dependency-free PDF summary; reports avoid raw transcripts by design."""
    def escape(value: str) -> str:
        return value.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)").encode("latin-1", "replace").decode("latin-1")
    commands = ["BT", "/F1 12 Tf", "50 760 Td"]
    for index, line in enumerate(lines[:45]):
        if index: commands.append("0 -16 Td")
        commands.append(f"({escape(line)}) Tj")
    commands.append("ET")
    content = "\n".join(commands).encode("latin-1")
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length " + str(len(content)).encode() + b" >>\nstream\n" + content + b"\nendstream",
    ]
    payload = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for index, item in enumerate(objects, start=1):
        offsets.append(len(payload)); payload.extend(f"{index} 0 obj\n".encode()); payload.extend(item); payload.extend(b"\nendobj\n")
    xref = len(payload); payload.extend(f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode())
    for offset in offsets[1:]: payload.extend(f"{offset:010d} 00000 n \n".encode())
    payload.extend(f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode())
    return bytes(payload)


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or get_settings()
    app = FastAPI(title=settings.app_name, version="2.0.0", docs_url="/api/docs" if settings.environment != "production" else None)
    app.state.settings = settings
    app.state.stt_provider = make_stt_provider(settings)
    app.state.assessment_service = AssessmentService(settings, ClassBudget())
    app.state.login_limit = WindowRateLimit(60, 60)
    app.state.upload_limit = WindowRateLimit(20, 60)
    app.state.join_limit = WindowRateLimit(20, 60)
    app.state.response_limit = WindowRateLimit(30, 60)
    app.state.assistant_limit = WindowRateLimit(30, 60)

    app.add_middleware(
        CORSMiddleware, allow_origins=settings.allowed_origins, allow_credentials=True,
        allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Authorization", "Content-Type", "X-CSRF-Token"],
    )

    @app.middleware("http")
    async def secure_request(request: Request, call_next):
        length = request.headers.get("content-length")
        if length and int(length) > settings.request_max_bytes:
            return JSONResponse({"detail": "This recording is too large. Keep it short and try again."}, status_code=413)
        started = time.perf_counter()
        try:
            response = await call_next(request)
        except Exception:
            logger.exception("request_failed path=%s", request.url.path)
            raise
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "microphone=(self), geolocation=()"
        response.headers["Content-Security-Policy"] = "default-src 'self'; script-src 'self'; connect-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
        response.headers["Cache-Control"] = "no-store" if request.url.path.startswith("/api/") else "public, max-age=300"
        logger.info("request_complete method=%s path=%s status=%s latency_ms=%s", request.method, request.url.path, response.status_code, round((time.perf_counter() - started) * 1000))
        return response

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.post("/api/auth/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED)
    def register(payload: TeacherCredentials, response: FastAPIResponse, db: Session = Depends(get_db)):
        email = payload.email.lower()
        if db.scalar(select(Teacher).where(Teacher.email == email)):
            raise HTTPException(status_code=409, detail="An account already exists for this email.")
        teacher = Teacher(email=email, password_hash=hash_password(payload.password))
        db.add(teacher)
        db.commit()
        return TokenOut(csrf_token=set_session_cookies(response, teacher.id, "teacher", settings))

    @app.post("/api/auth/login", response_model=TokenOut)
    def login(payload: TeacherCredentials, request: Request, response: FastAPIResponse, db: Session = Depends(get_db)):
        address = request.client.host if request.client else "unknown"
        if not app.state.login_limit.accept(address):
            raise HTTPException(status_code=429, detail="Too many sign-in attempts. Please wait a minute.")
        teacher = db.scalar(select(Teacher).where(Teacher.email == payload.email.lower()))
        if not teacher or not verify_password(payload.password, teacher.password_hash):
            raise HTTPException(status_code=401, detail="Email or password is incorrect.")
        return TokenOut(csrf_token=set_session_cookies(response, teacher.id, "teacher", settings))

    @app.get("/api/classes", response_model=list[ClassroomOut])
    def list_classes(teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        return db.scalars(select(Classroom).where(Classroom.teacher_id == teacher.id).order_by(Classroom.name)).all()

    @app.post("/api/classes", response_model=ClassroomOut, status_code=status.HTTP_201_CREATED)
    def create_class(payload: ClassroomCreate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        if not payload.guardian_consent:
            raise HTTPException(status_code=422, detail="Confirm appropriate consent before creating a student class.")
        code = class_code()
        while db.scalar(select(Classroom.id).where(Classroom.code == code)):
            code = class_code()
        classroom = Classroom(teacher_id=teacher.id, name=payload.name.strip(), code=code, retain_audio=payload.retain_audio, guardian_consent_at=datetime.now(timezone.utc))
        db.add(classroom)
        db.commit()
        db.refresh(classroom)
        return classroom

    @app.delete("/api/classes/{classroom_id}", status_code=204)
    def delete_class(classroom_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        classroom = owned_class(db, teacher, classroom_id)
        db.delete(classroom)
        db.commit()

    @app.patch("/api/classes/{classroom_id}", response_model=ClassroomOut)
    def update_class(classroom_id: str, payload: ClassroomUpdate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        classroom = owned_class(db, teacher, classroom_id)
        for key, value in payload.model_dump(exclude_none=True).items():
            setattr(classroom, key, value.strip() if isinstance(value, str) else value)
        db.commit(); db.refresh(classroom)
        return classroom

    @app.post("/api/classes/{classroom_id}/rotate-code", response_model=ClassroomOut)
    def rotate_class_code(classroom_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        classroom = owned_class(db, teacher, classroom_id)
        code = class_code()
        while db.scalar(select(Classroom.id).where(Classroom.code == code)):
            code = class_code()
        classroom.code = code
        db.commit(); db.refresh(classroom)
        return classroom

    @app.delete("/api/classes/{classroom_id}/students/{student_id}", status_code=204)
    def delete_student_data(classroom_id: str, student_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        owned_class(db, teacher, classroom_id)
        student = db.scalar(select(Student).where(Student.id == student_id, Student.classroom_id == classroom_id))
        if not student:
            raise HTTPException(status_code=404, detail="That student was not found.")
        db.delete(student)
        db.commit()

    @app.post("/api/classes/{classroom_id}/checkpoints/from-voice", response_model=VoiceCheckpointOut)
    def generate_voice_checkpoint(classroom_id: str, payload: VoiceCheckpointCreate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        owned_class(db, teacher, classroom_id)
        data = build_checkpoint_from_voice(payload.teacher_prompt, payload.language)
        return VoiceCheckpointOut(**data)

    @app.post("/api/classes/{classroom_id}/checkpoints", response_model=CheckpointOut, status_code=status.HTTP_201_CREATED)
    def create_checkpoint(classroom_id: str, payload: CheckpointCreate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        classroom = owned_class(db, teacher, classroom_id)
        topic_id = None
        if payload.topic:
            topic = Topic(classroom_id=classroom.id, title=payload.topic.strip())
            db.add(topic)
            db.flush()
            topic_id = topic.id
        checkpoint = Checkpoint(classroom_id=classroom.id, topic_id=topic_id, question=payload.question.strip(), language=payload.language)
        db.add(checkpoint)
        db.commit()
        db.refresh(checkpoint)
        return checkpoint

    @app.patch("/api/checkpoints/{checkpoint_id}", response_model=CheckpointOut)
    def update_checkpoint(checkpoint_id: str, payload: CheckpointUpdate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        checkpoint = db.scalar(select(Checkpoint).join(Classroom).where(Checkpoint.id == checkpoint_id, Classroom.teacher_id == teacher.id))
        if not checkpoint:
            raise HTTPException(status_code=404, detail="That checkpoint was not found.")
        for key, value in payload.model_dump(exclude_none=True).items():
            setattr(checkpoint, key, value.strip() if isinstance(value, str) else value)
        db.commit(); db.refresh(checkpoint)
        return checkpoint

    @app.post("/api/checkpoints/{checkpoint_id}/close", response_model=CheckpointOut)
    def close_checkpoint(checkpoint_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        checkpoint = db.scalar(select(Checkpoint).join(Classroom).where(Checkpoint.id == checkpoint_id, Classroom.teacher_id == teacher.id))
        if not checkpoint:
            raise HTTPException(status_code=404, detail="That checkpoint was not found.")
        checkpoint.is_open = False
        db.commit(); db.refresh(checkpoint)
        return checkpoint

    @app.get("/api/checkpoints/{checkpoint_id}/summary", response_model=CheckpointSummaryOut)
    def checkpoint_summary(checkpoint_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        checkpoint = db.scalar(select(Checkpoint).join(Classroom).options(joinedload(Checkpoint.classroom)).where(Checkpoint.id == checkpoint_id, Classroom.teacher_id == teacher.id))
        if not checkpoint:
            raise HTTPException(status_code=404, detail="That checkpoint was not found.")
        classroom = checkpoint.classroom
        students = db.scalars(select(Student).where(Student.classroom_id == classroom.id).order_by(func.lower(Student.pseudonym))).all()
        rows: list[DashboardStudent] = []
        levels = Counter()
        help_count = 0
        total_responded = 0
        misconceptions_list = []
        for student in students:
            responses = db.scalars(
                select(Response).options(joinedload(Response.assessment)).where(Response.student_id == student.id, Response.checkpoint_id == checkpoint.id).order_by(Response.created_at.desc())
            ).all()
            if responses:
                total_responded += 1
                latest_resp = responses[0]
                latest = latest_resp.assessment
                level = latest.understanding_level if latest else None
                if level:
                    levels[level] += 1
                needs_help = bool(latest and latest.needs_teacher_help)
                help_count += needs_help
                if latest and latest.misconception:
                    misconceptions_list.append(latest.misconception)
                rows.append(DashboardStudent(
                    student_id=student.id,
                    pseudonym=student.pseudonym,
                    response_count=len(responses),
                    understanding_level=level,
                    needs_teacher_help=needs_help,
                    latest_response_id=latest_resp.id,
                    latest_input_method=latest_resp.input_method,
                    first_transcript=next((item.transcript for item in reversed(responses) if item.input_method != "teachback"), None),
                    transcript=latest_resp.transcript,
                    misconception=latest.misconception if latest else None,
                    evidence=latest.evidence if latest else [],
                    is_override=latest.is_override if latest else False,
                    override_note=latest.override_note if latest else None,
                ))
            else:
                rows.append(DashboardStudent(
                    student_id=student.id,
                    pseudonym=student.pseudonym,
                    response_count=0,
                    understanding_level=None,
                    needs_teacher_help=False,
                ))
        top_misconceptions = [MisconceptionCount(text=idea, count=c) for idea, c in Counter(misconceptions_list).most_common(5)]
        return CheckpointSummaryOut(
            checkpoint_id=checkpoint.id,
            classroom_id=classroom.id,
            question=checkpoint.question,
            language=checkpoint.language,
            is_open=checkpoint.is_open,
            created_at=checkpoint.created_at,
            responses=total_responded,
            understood=levels["understood"],
            partial=levels["partial"],
            needs_support=levels["needs_support"],
            needs_teacher_help=help_count,
            misconceptions=top_misconceptions,
            students=rows,
        )

    @app.delete("/api/checkpoints/{checkpoint_id}", status_code=204)
    def delete_checkpoint(checkpoint_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        checkpoint = db.scalar(select(Checkpoint).join(Classroom).where(Checkpoint.id == checkpoint_id, Classroom.teacher_id == teacher.id))
        if not checkpoint:
            raise HTTPException(status_code=404, detail="That checkpoint was not found.")
        db.delete(checkpoint); db.commit()

    @app.patch("/api/topics/{topic_id}")
    def update_topic(topic_id: str, payload: TopicUpdate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        topic = db.scalar(select(Topic).join(Classroom).where(Topic.id == topic_id, Classroom.teacher_id == teacher.id))
        if not topic:
            raise HTTPException(status_code=404, detail="That topic was not found.")
        topic.title = payload.title.strip(); db.commit()
        return {"id": topic.id, "title": topic.title}

    @app.delete("/api/topics/{topic_id}", status_code=204)
    def delete_topic(topic_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        topic = db.scalar(select(Topic).join(Classroom).where(Topic.id == topic_id, Classroom.teacher_id == teacher.id))
        if not topic:
            raise HTTPException(status_code=404, detail="That topic was not found.")
        db.delete(topic); db.commit()

    @app.get("/api/classes/{classroom_id}/dashboard", response_model=DashboardOut)
    def dashboard(classroom_id: str, checkpoint_id: str | None = None, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        classroom = owned_class(db, teacher, classroom_id)
        all_checkpoints = db.scalars(
            select(Checkpoint).where(Checkpoint.classroom_id == classroom.id).order_by(Checkpoint.created_at.desc())
        ).all()
        if checkpoint_id:
            checkpoint = db.scalar(select(Checkpoint).where(Checkpoint.id == checkpoint_id, Checkpoint.classroom_id == classroom.id))
        else:
            checkpoint = next((c for c in all_checkpoints if c.is_open), all_checkpoints[0] if all_checkpoints else None)

        students = db.scalars(select(Student).where(Student.classroom_id == classroom.id).order_by(func.lower(Student.pseudonym))).all()
        rows: list[DashboardStudent] = []
        levels = Counter()
        help_count = 0
        total_responses = 0
        misconceptions_list = []
        for student in students:
            responses = db.scalars(
                select(Response).options(joinedload(Response.assessment)).where(
                    Response.student_id == student.id,
                    Response.checkpoint_id == (checkpoint.id if checkpoint else None)
                ).order_by(Response.created_at.desc())
            ).all() if checkpoint else []
            if responses:
                total_responses += 1  # 1 per student, never counted multiple times
                latest_resp = responses[0]
                latest = latest_resp.assessment
                level = latest.understanding_level if latest else None
                if level:
                    levels[level] += 1
                needs_help = bool(latest and latest.needs_teacher_help)
                help_count += needs_help
                if latest and latest.misconception:
                    misconceptions_list.append(latest.misconception)
                rows.append(DashboardStudent(
                    student_id=student.id,
                    pseudonym=student.pseudonym,
                    response_count=len(responses),
                    understanding_level=level,
                    needs_teacher_help=needs_help,
                    latest_response_id=latest_resp.id,
                    latest_input_method=latest_resp.input_method,
                    first_transcript=next((item.transcript for item in reversed(responses) if item.input_method != "teachback"), None),
                    transcript=latest_resp.transcript,
                    misconception=latest.misconception if latest else None,
                    evidence=latest.evidence if latest else [],
                    is_override=latest.is_override if latest else False,
                    override_note=latest.override_note if latest else None,
                ))
            else:
                rows.append(DashboardStudent(
                    student_id=student.id,
                    pseudonym=student.pseudonym,
                    response_count=0,
                    understanding_level=None,
                    needs_teacher_help=False,
                ))
        top_misconceptions = [MisconceptionCount(text=idea, count=c) for idea, c in Counter(misconceptions_list).most_common(5)]
        return DashboardOut(
            class_id=classroom.id,
            class_name=classroom.name,
            class_code=classroom.code,
            checkpoint_id=checkpoint.id if checkpoint else None,
            checkpoint_question=checkpoint.question if checkpoint else None,
            responses=total_responses,
            understood=levels["understood"],
            partial=levels["partial"],
            needs_support=levels["needs_support"],
            needs_teacher_help=help_count,
            students=rows,
            checkpoints=[checkpoint_out(c) for c in all_checkpoints],
            misconceptions=top_misconceptions,
        )

    @app.post("/api/demo/seed", response_model=ClassroomOut, status_code=status.HTTP_201_CREATED)
    def seed_demo(teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        """Explicitly labelled replay data; it never calls STT or an LLM."""
        name = "Demo replay - Class 8 Science"
        existing = db.scalar(select(Classroom).where(
            Classroom.teacher_id == teacher.id, Classroom.name.like("Demo replay%Class 8 Science")
        ).order_by(Classroom.created_at).limit(1))
        if existing:
            return existing
        code = class_code()
        while db.scalar(select(Classroom.id).where(Classroom.code == code)):
            code = class_code()
        classroom = Classroom(teacher_id=teacher.id, name=name, code=code, guardian_consent_at=datetime.now(timezone.utc))
        db.add(classroom); db.flush()
        checkpoint = Checkpoint(classroom_id=classroom.id, question="Why do fractions need a common denominator before we add them?", language="en-IN")
        db.add(checkpoint); db.flush()
        demo_answers = [
            ("Blue Kite", "A half slice and a third slice are different sizes, so we make equal-sized sixths before adding."),
            ("Green Comet", "Denominator same hona chahiye kyunki alag size ke pieces directly add nahi hote."),
            ("Orange Fox", "Add the top numbers 1+1=2 and bottom numbers 2+3=5, so 2/5."),
            ("Silver Star", "Pehle denominator barabar karte hain taaki units match ho sakein."),
            ("Bright Moon", "Half and third are different portions, common denominator makes matching parts."),
        ]
        for pseudonym, transcript in demo_answers:
            student = Student(classroom_id=classroom.id, pseudonym=pseudonym)
            db.add(student); db.flush()
            response = Response(checkpoint_id=checkpoint.id, student_id=student.id, transcript=transcript, language="hi-IN" if "hona" in transcript or "Pehle" in transcript else "en-IN", input_method="demo-replay")
            db.add(response); db.flush()
            payload = rules_assessment(checkpoint.question, transcript)
            assessment = Assessment(response_id=response.id, **payload.model_dump())
            db.add(assessment)
        db.commit(); db.refresh(classroom)
        return classroom

    @app.get("/api/classes/{classroom_id}/metrics", response_model=MetricsOut)
    def metrics(classroom_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        owned_class(db, teacher, classroom_id)
        usage = db.scalars(select(AIUsage).where(AIUsage.classroom_id == classroom_id)).all()
        return MetricsOut(ai_calls=len(usage), ai_failures=sum(not item.succeeded for item in usage), average_latency_ms=round(sum(item.latency_ms for item in usage) / len(usage)) if usage else 0, estimated_cost_usd=round(sum(item.estimated_cost_usd for item in usage), 4))

    @app.get("/api/classes/{classroom_id}/report.csv")
    def export_csv(classroom_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        owned_class(db, teacher, classroom_id)
        rows = db.execute(select(Student.pseudonym, Checkpoint.question, Response.transcript, Assessment.understanding_level, Assessment.needs_teacher_help, Assessment.model_version).join(Response, Response.student_id == Student.id).join(Checkpoint, Checkpoint.id == Response.checkpoint_id).outerjoin(Assessment, Assessment.response_id == Response.id).where(Student.classroom_id == classroom_id).order_by(Student.pseudonym, Response.created_at)).all()
        stream = io.StringIO(); writer = csv.writer(stream); writer.writerow(["pseudonym", "checkpoint", "transcript", "understanding_level", "needs_teacher_help", "engine"]); writer.writerows(rows)
        return StreamingResponse(iter([stream.getvalue()]), media_type="text/csv", headers={"Content-Disposition": "attachment; filename=classpulse-report.csv"})

    @app.get("/api/classes/{classroom_id}/report.pdf")
    def export_pdf(classroom_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        classroom = owned_class(db, teacher, classroom_id)
        rows = db.execute(select(Student.pseudonym, Assessment.understanding_level, Assessment.needs_teacher_help).join(Response, Response.student_id == Student.id).outerjoin(Assessment, Assessment.response_id == Response.id).where(Student.classroom_id == classroom_id).order_by(Student.pseudonym, Response.created_at.desc())).all()
        lines = [f"ClassPulse report — {classroom.name}", "Concept coverage signals, not marks or rankings.", ""]
        lines.extend(f"{name}: {(level or 'awaiting response').replace('_', ' ')}{' — follow up' if help else ''}" for name, level, help in rows)
        return StreamingResponse(iter([simple_pdf(lines)]), media_type="application/pdf", headers={"Content-Disposition": "attachment; filename=classpulse-report.pdf"})

    @app.get("/api/teachback/{misconception_key}", response_model=TeachBackContentOut)
    def get_teachback(misconception_key: str):
        content = get_teachback_content(misconception_key=misconception_key)
        return TeachBackContentOut(**content)

    @app.get("/api/teachback", response_model=TeachBackContentOut)
    def query_teachback(topic: str | None = None, misconception: str | None = None):
        content = get_teachback_content(misconception_text=" ".join(filter(None, (topic, misconception))))
        return TeachBackContentOut(**content)

    @app.post("/api/student/responses/{response_id}/teachback", response_model=TeachBackResultOut)
    async def submit_teachback_response(
        response_id: str,
        payload: TeachBackSubmit,
        request: Request,
        principal: dict = Depends(current_principal),
        db: Session = Depends(get_db),
    ):
        address = request.client.host if request.client else "unknown"
        if not app.state.response_limit.accept(address):
            raise HTTPException(status_code=429, detail="Too many submissions. Please wait a minute.")
        if principal["role"] != "student":
            raise HTTPException(status_code=403, detail="Student access is required.")
        initial_response = db.scalar(
            select(Response).options(joinedload(Response.assessment), joinedload(Response.checkpoint).joinedload(Checkpoint.classroom)).where(Response.id == response_id)
        )
        if not initial_response or initial_response.student_id != principal["id"]:
            raise HTTPException(status_code=404, detail="Initial response was not found.")
        
        new_response = Response(
            checkpoint_id=initial_response.checkpoint_id,
            student_id=initial_response.student_id,
            transcript=payload.transcript,
            language=payload.language,
            input_method="teachback",
        )
        db.add(new_response)
        db.flush()
        new_assessment = await app.state.assessment_service.assess_response(db, initial_response.checkpoint.classroom, new_response)
        new_response.assessment = new_assessment
        
        old_level = initial_response.assessment.understanding_level if initial_response.assessment else "needs_support"
        new_level = new_assessment.understanding_level
        resolution = compute_resolution_status(old_level, new_level)
        
        db.commit()
        db.refresh(new_response)
        return TeachBackResultOut(
            response=response_out(new_response),
            resolution_status=resolution,
            old_understanding_level=old_level,
            new_understanding_level=new_level,
        )

    @app.post("/api/student/join", response_model=StudentSessionOut)
    def student_join(payload: StudentJoin, response: FastAPIResponse, request: Request, db: Session = Depends(get_db)):
        address = request.client.host if request.client else "unknown"
        if not app.state.join_limit.accept(address):
            raise HTTPException(status_code=429, detail="Too many attempts. Please wait a minute before trying again.")
        if not payload.consent:
            raise HTTPException(status_code=422, detail="Consent is required before submitting a response.")
        classroom = db.scalar(select(Classroom).where(Classroom.code == payload.class_code.upper()))
        if not classroom or not classroom.guardian_consent_at:
            raise HTTPException(status_code=404, detail="That class code is not available.")
        pseudonym = " ".join(payload.pseudonym.split())
        student = db.scalar(select(Student).where(Student.classroom_id == classroom.id, Student.pseudonym == pseudonym))
        if not student:
            student = Student(classroom_id=classroom.id, pseudonym=pseudonym)
            db.add(student)
            db.commit()
            db.refresh(student)
        return StudentSessionOut(csrf_token=set_session_cookies(response, student.id, "student", settings), student_id=student.id, classroom_name=classroom.name)

    @app.get("/api/student/current-checkpoint", response_model=StudentCheckpointOut)
    def current_checkpoint(principal: dict = Depends(current_principal), db: Session = Depends(get_db)):
        if principal["role"] != "student":
            raise HTTPException(status_code=403, detail="Student access is required.")
        student = db.get(Student, principal["id"])
        if not student:
            raise HTTPException(status_code=401, detail="Your student session is no longer available.")
        checkpoint = db.scalar(select(Checkpoint).where(Checkpoint.classroom_id == student.classroom_id, Checkpoint.is_open.is_(True)).order_by(Checkpoint.created_at.desc()))
        if not checkpoint:
            raise HTTPException(status_code=404, detail="There is no open checkpoint for this class yet.")
        return StudentCheckpointOut(**checkpoint_out(checkpoint).model_dump(), classroom_name=student.classroom.name, student_id=student.id)

    @app.post("/api/voice/transcribe")
    async def transcribe_voice(request: Request, audio: UploadFile = File(...), language: str = Form("en-IN"), principal: dict = Depends(current_principal)):
        if language not in {"en-IN", "hi-IN", "mr-IN", "kok-IN"}:
            raise HTTPException(status_code=422, detail="Choose one of the supported classroom languages.")
        if audio.content_type not in ALLOWED_AUDIO_TYPES:
            raise HTTPException(status_code=415, detail="Please record a WebM, OGG, WAV, MP3, or MP4 audio clip.")
        address = request.client.host if request.client else "unknown"
        if not app.state.upload_limit.accept(address):
            raise HTTPException(status_code=429, detail="Too many audio uploads. Please wait a minute.")
        raw = await audio.read(settings.max_audio_bytes + 1)
        if not raw or len(raw) > settings.max_audio_bytes:
            raise HTTPException(status_code=413, detail="Keep recordings under 6 MB and try again.")
        try:
            result = await app.state.stt_provider.transcribe(raw, audio.content_type, language)
        except TranscriptionUnavailable as exc:
            raise HTTPException(status_code=503, detail=str(exc))
        # Audio is intentionally discarded here; no raw recording is persisted.
        return {"transcript": result.transcript, "language_used": result.language_used, "fallback_used": result.fallback_used, "provider": result.provider}

    @app.post("/api/student/responses", response_model=ResponseOut, status_code=status.HTTP_201_CREATED)
    async def create_student_response(payload: ResponseCreate, request: Request, principal: dict = Depends(current_principal), db: Session = Depends(get_db)):
        address = request.client.host if request.client else "unknown"
        if not app.state.response_limit.accept(address):
            raise HTTPException(status_code=429, detail="Too many submissions. Please wait a minute.")
        if principal["role"] != "student":
            raise HTTPException(status_code=403, detail="Student access is required.")
        student = db.get(Student, principal["id"])
        response_id = str(payload.submission_id) if payload.submission_id else None

        def replay():
            existing = db.get(Response, response_id) if response_id else None
            if existing is None:
                return None
            if (
                existing.student_id != principal["id"]
                or existing.checkpoint_id != payload.checkpoint_id
                or existing.transcript != payload.transcript
                or existing.language != payload.language
                or existing.input_method != payload.input_method
            ):
                raise HTTPException(status_code=409, detail="This submission ID is already in use.")
            return response_out(existing)

        previous = replay()
        if previous is not None:
            return previous

        checkpoint = db.scalar(select(Checkpoint).options(joinedload(Checkpoint.classroom)).where(Checkpoint.id == payload.checkpoint_id, Checkpoint.is_open.is_(True)))
        if not student or not checkpoint or checkpoint.classroom_id != student.classroom_id:
            raise HTTPException(status_code=404, detail="That checkpoint is not available to this student.")
        response = Response(id=response_id, checkpoint_id=checkpoint.id, student_id=student.id, transcript=payload.transcript, language=payload.language, input_method=payload.input_method)
        db.add(response)
        try:
            db.flush()
        except IntegrityError:
            db.rollback()
            previous = replay()
            if previous is not None:
                return previous
            raise
        assessment = await app.state.assessment_service.assess_response(db, checkpoint.classroom, response)
        response.assessment = assessment
        db.commit()
        db.refresh(response)
        return response_out(response)

    @app.patch("/api/responses/{response_id}", response_model=ResponseOut)
    async def edit_response(response_id: str, payload: ResponseUpdate, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        response = db.scalar(select(Response).join(Checkpoint).join(Classroom).options(joinedload(Response.checkpoint), joinedload(Response.assessment)).where(Response.id == response_id, Classroom.teacher_id == teacher.id))
        if not response:
            raise HTTPException(status_code=404, detail="That response was not found.")
        response.transcript = " ".join(payload.transcript.split())
        if response.assessment:
            db.delete(response.assessment); db.flush()
        assessment = await app.state.assessment_service.assess_response(db, response.checkpoint.classroom, response)
        response.assessment = assessment
        db.commit(); db.refresh(response)
        return response_out(response)

    @app.delete("/api/responses/{response_id}", status_code=204)
    def delete_response(response_id: str, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        response = db.scalar(select(Response).join(Checkpoint).join(Classroom).where(Response.id == response_id, Classroom.teacher_id == teacher.id))
        if not response:
            raise HTTPException(status_code=404, detail="That response was not found.")
        db.delete(response); db.commit()

    @app.patch("/api/responses/{response_id}/assessment", response_model=AssessmentOut)
    def override_assessment(response_id: str, payload: AssessmentOverride, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        response = db.scalar(select(Response).join(Checkpoint).join(Classroom).options(joinedload(Response.assessment)).where(Response.id == response_id, Classroom.teacher_id == teacher.id))
        if not response or not response.assessment:
            raise HTTPException(status_code=404, detail="That response was not found.")
        for key, value in payload.model_dump().items():
            setattr(response.assessment, key, value)
        response.assessment.is_override = True
        db.commit()
        db.refresh(response.assessment)
        return response.assessment

    @app.post("/api/assistant/query", response_model=AssistantAnswer)
    def teacher_assistant(payload: AssistantQuery, request: Request, teacher: Teacher = Depends(current_teacher), db: Session = Depends(get_db)):
        address = request.client.host if request.client else "unknown"
        if not app.state.assistant_limit.accept(address):
            raise HTTPException(status_code=429, detail="Too many questions. Please wait a minute.")
        return answer_teacher_question(db, teacher, payload.question, classroom_id=payload.classroom_id)

    return app


app = create_app()
