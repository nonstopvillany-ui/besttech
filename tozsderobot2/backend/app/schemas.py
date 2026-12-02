from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class LoginIn(BaseModel):
    username: str = Field(max_length=64)
    password: str = Field(max_length=256)


class TotpIn(BaseModel):
    code: str = Field(min_length=6, max_length=8)


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str
    totp_code: str


class MeOut(BaseModel):
    username: str
    display_name: str
    role: str
    mfa_enabled: bool
    mfa_verified: bool
    csrf_token: str | None = None


class TaskIn(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=20000)
    prompt: str = Field(default="", max_length=20000)
    acceptance_criteria: str = Field(default="", max_length=10000)
    risk_level: str = Field(default="medium", pattern="^(low|medium|high|critical)$")
    allowed_paths: list[str] = Field(default_factory=list, max_length=50)
    base_branch: str = Field(default="main", max_length=128, pattern=r"^[A-Za-z0-9._/-]+$")


class TaskPatch(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=20000)
    prompt: str | None = Field(default=None, max_length=20000)
    acceptance_criteria: str | None = Field(default=None, max_length=10000)
    risk_level: str | None = Field(default=None, pattern="^(low|medium|high|critical)$")
    allowed_paths: list[str] | None = Field(default=None, max_length=50)
    base_branch: str | None = Field(default=None, max_length=128, pattern=r"^[A-Za-z0-9._/-]+$")


class TaskOut(ORM):
    id: int
    title: str
    description: str
    prompt: str
    acceptance_criteria: str
    risk_level: str
    allowed_paths: list[str]
    base_branch: str
    work_branch: str
    status: str
    status_label: str = ""
    spec_version: int
    created_at: datetime
    updated_at: datetime


class EventOut(ORM):
    id: int
    ts: datetime
    from_status: str
    to_status: str
    actor: str
    note: str


class AnalysisOut(ORM):
    id: int
    kind: str
    model: str
    status: str
    output: dict
    error: str
    cost_usd: float
    applied: bool
    created_at: datetime


class ApprovalOut(ORM):
    id: int
    kind: str
    spec_hash: str
    approved_at: datetime
    expires_at: datetime
    comment: str
    consumed_at: datetime | None
    revoked_at: datetime | None


class TestReportOut(ORM):
    __test__ = False
    id: int
    success: bool
    passed: int
    failed: int
    skipped: int
    errors: int
    duration_s: float
    command: str
    output: str
    created_at: datetime


class JobOut(ORM):
    id: int
    task_id: int
    status: str
    worker_id: str
    queued_at: datetime
    started_at: datetime | None
    finished_at: datetime | None
    work_branch: str
    commit_sha: str
    changed_files: list[str]
    diff_stat: str
    policy_violations: list[str]
    error: str
    cost_usd: float


class JobDetailOut(JobOut):
    diff_excerpt: str
    report: str
    agent_output: str
    tests: list[TestReportOut] = []


class TaskDetailOut(TaskOut):
    events: list[EventOut]
    analyses: list[AnalysisOut]
    approvals: list[ApprovalOut]
    jobs: list[JobOut]
    effective_risk: str
    auto_executable: bool
    spec_hash: str


class ApproveIn(BaseModel):
    totp_code: str = Field(min_length=6, max_length=8)
    comment: str = Field(default="", max_length=1000)


class ApplyAnalysisIn(BaseModel):
    fields: list[str] = Field(default_factory=lambda: ["prompt", "acceptance_criteria"])


class ReleaseIn(BaseModel):
    version: str = Field(pattern=r"^v?\d+\.\d+\.\d+([-.][0-9A-Za-z.]+)?$")
    title: str = Field(default="", max_length=200)
    notes: str = Field(default="", max_length=20000)
    task_ids: list[int] = Field(default_factory=list)


class ReleaseOut(ORM):
    id: int
    version: str
    title: str
    notes: str
    status: str
    task_ids: list[int]
    created_at: datetime
    released_at: datetime | None


class IncidentIn(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=20000)
    severity: str = Field(default="medium", pattern="^(low|medium|high|critical)$")
    task_id: int | None = None


class IncidentPatch(BaseModel):
    status: str | None = Field(default=None, pattern="^(open|investigating|resolved)$")
    severity: str | None = Field(default=None, pattern="^(low|medium|high|critical)$")
    description: str | None = Field(default=None, max_length=20000)


class IncidentOut(ORM):
    id: int
    title: str
    description: str
    severity: str
    status: str
    source: str
    task_id: int | None
    created_at: datetime
    resolved_at: datetime | None


class AuditOut(ORM):
    id: int
    ts: datetime
    actor: str
    action: str
    entity_type: str
    entity_id: str
    details: dict
    hash: str


class PolicyIn(BaseModel):
    auto_execute_levels: list[str]
    max_attempts: int = Field(ge=1, le=5)
    monthly_run_limit: int = Field(ge=0, le=10000)
    totp_code: str = Field(min_length=6, max_length=8)


class ServiceTokenIn(BaseModel):
    username: str = Field(pattern=r"^[a-z0-9_-]{3,64}$")
    role: str = Field(pattern="^(dev_service|ai_analyst|monitoring)$")
    name: str = Field(max_length=128)
    scopes: list[str]
    expires_days: int = Field(default=90, ge=1, le=365)
    totp_code: str = Field(min_length=6, max_length=8)
