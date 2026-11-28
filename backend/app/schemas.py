from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class APIModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class TeacherCredentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=128)


class TokenOut(BaseModel):
    csrf_token: str


class ClassroomCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    guardian_consent: bool
    retain_audio: bool = False


class ClassroomOut(APIModel):
    id: str
    name: str
    code: str
    guardian_consent_at: datetime | None
    retain_audio: bool
    created_at: datetime


class ClassroomUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    retain_audio: bool | None = None


class CheckpointCreate(BaseModel):
    question: str = Field(min_length=5, max_length=2000)
    language: Literal["en-IN", "hi-IN", "mr-IN", "kok-IN"] = "en-IN"
    topic: str | None = Field(default=None, max_length=160)


class CheckpointOut(APIModel):
    id: str
    classroom_id: str
    question: str
    language: str
    is_open: bool
    created_at: datetime


class CheckpointUpdate(BaseModel):
    question: str | None = Field(default=None, min_length=5, max_length=2000)
    language: Literal["en-IN", "hi-IN", "mr-IN", "kok-IN"] | None = None
    is_open: bool | None = None


class TopicUpdate(BaseModel):
    title: str = Field(min_length=2, max_length=160)


class StudentJoin(BaseModel):
    class_code: str = Field(min_length=6, max_length=12, pattern=r"^[A-Za-z0-9]+$")
    pseudonym: str = Field(min_length=2, max_length=40, pattern=r"^[A-Za-z0-9 ._-]+$")
    consent: bool


class StudentSessionOut(TokenOut):
    student_id: str
    classroom_name: str
    student_id: str


class StudentCheckpointOut(CheckpointOut):
    classroom_name: str


class VoiceCheckpointCreate(BaseModel):
    teacher_prompt: str = Field(min_length=3, max_length=2000)
    language: Literal["en-IN", "hi-IN", "mr-IN", "kok-IN"] = "en-IN"


class VoiceCheckpointOut(BaseModel):
    question: str
    objective: str
    language: str
    topic: str | None = None


class MisconceptionCount(BaseModel):
    text: str
    count: int


class TeachBackContentOut(BaseModel):
    misconception_key: str
    misconception_pattern: str
    example: str | None = None
    explanation: str
    scenario_question: str
    topic: str
    content_type: str = "fixed/template-based"


class TeachBackSubmit(BaseModel):
    transcript: str = Field(min_length=1, max_length=6000)
    language: Literal["en-IN", "hi-IN", "mr-IN", "kok-IN"] = "en-IN"
    input_method: Literal["speech", "typed", "teachback"] = "teachback"

    @field_validator("transcript")
    @classmethod
    def tidy_transcript(cls, value: str) -> str:
        return " ".join(value.split())


class ResponseCreate(BaseModel):
    submission_id: UUID | None = None
    checkpoint_id: str
    transcript: str = Field(min_length=1, max_length=6000)
    language: Literal["en-IN", "hi-IN", "mr-IN", "kok-IN"] = "en-IN"
    input_method: Literal["speech", "typed", "teachback"] = "typed"

    @field_validator("transcript")
    @classmethod
    def tidy_transcript(cls, value: str) -> str:
        return " ".join(value.split())


class ResponseUpdate(BaseModel):
    transcript: str = Field(min_length=1, max_length=6000)


class AssessmentPayload(BaseModel):
    understanding_level: Literal["understood", "partial", "needs_support"]
    concepts_understood: list[str] = Field(default_factory=list, max_length=8)
    concepts_missing: list[str] = Field(default_factory=list, max_length=8)
    misconception: str | None = Field(default=None, max_length=500)
    evidence: list[str] = Field(default_factory=list, max_length=4)
    confidence: float = Field(ge=0, le=1)
    needs_teacher_help: bool
    language_detected: str = Field(min_length=2, max_length=12)
    model_version: str = Field(min_length=1, max_length=120)


class AssessmentOut(AssessmentPayload):
    model_config = ConfigDict(from_attributes=True)
    id: str
    response_id: str
    is_override: bool
    override_note: str | None


class ResponseOut(APIModel):
    id: str
    checkpoint_id: str
    student_id: str
    transcript: str
    language: str
    input_method: str
    created_at: datetime
    assessment: AssessmentOut | None = None


class TeachBackResultOut(BaseModel):
    response: ResponseOut
    resolution_status: Literal["resolved", "partly_resolved", "still_needs_support"]
    old_understanding_level: str
    new_understanding_level: str


class AssessmentOverride(AssessmentPayload):
    override_note: str = Field(min_length=2, max_length=500)


class AssistantQuery(BaseModel):
    question: str = Field(min_length=3, max_length=500)
    classroom_id: str | None = None


class AssistantAnswer(BaseModel):
    answer: str
    tool: str | None
    student_labels: list[str] = Field(default_factory=list)


class DashboardStudent(APIModel):
    student_id: str | None = None
    pseudonym: str
    response_count: int
    understanding_level: str | None
    needs_teacher_help: bool
    latest_response_id: str | None = None
    latest_input_method: str | None = None
    first_transcript: str | None = None
    transcript: str | None = None
    misconception: str | None = None
    evidence: list[str] = Field(default_factory=list)
    is_override: bool = False
    override_note: str | None = None


class DashboardOut(BaseModel):
    class_id: str
    class_name: str | None = None
    class_code: str | None = None
    checkpoint_id: str | None = None
    checkpoint_question: str | None = None
    responses: int
    understood: int
    partial: int
    needs_support: int
    needs_teacher_help: int
    students: list[DashboardStudent]
    checkpoints: list[CheckpointOut] = Field(default_factory=list)
    misconceptions: list[MisconceptionCount] = Field(default_factory=list)


class CheckpointSummaryOut(BaseModel):
    checkpoint_id: str
    classroom_id: str
    question: str
    language: str
    is_open: bool
    created_at: datetime
    responses: int
    understood: int
    partial: int
    needs_support: int
    needs_teacher_help: int
    misconceptions: list[MisconceptionCount]
    students: list[DashboardStudent]


class MetricsOut(BaseModel):
    ai_calls: int
    ai_failures: int
    average_latency_ms: int
    estimated_cost_usd: float
