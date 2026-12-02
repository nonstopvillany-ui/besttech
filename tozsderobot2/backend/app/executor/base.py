import re
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Protocol


@dataclass
class ExecutionRequest:
    task_id: int
    job_id: int
    title: str
    prompt: str
    acceptance_criteria: str
    allowed_paths: list[str]
    base_branch: str
    work_branch: str
    risk_level: str


@dataclass
class TestResult:
    __test__ = False
    success: bool = False
    passed: int = 0
    failed: int = 0
    skipped: int = 0
    errors: int = 0
    duration_s: float = 0.0
    command: str = ""
    output: str = ""


@dataclass
class ExecutionResult:
    success: bool
    commit_sha: str = ""
    changed_files: list[str] = field(default_factory=list)
    diff_stat: str = ""
    diff_excerpt: str = ""
    agent_output: str = ""
    report: str = ""
    test: TestResult | None = None
    error: str = ""
    cost_usd: float = 0.0


class Executor(Protocol):
    def prepare_and_run_agent(self, req: ExecutionRequest) -> ExecutionResult:
        """Elkülönített munkaterület + Claude Code futtatás. Teszt még nem fut."""

    def run_tests(self, req: ExecutionRequest, result: ExecutionResult) -> TestResult:
        """A módosított munkaterületen futtatja a teszteket (hálózat nélkül)."""

    def finalize(self, req: ExecutionRequest, result: ExecutionResult, publish: bool) -> None:
        """Commit/push (csak a munkaágra – soha nem a fő ágra), takarítás."""


PhaseCallback = Callable[[str], None]


def parse_test_summary(output: str) -> dict:
    """pytest / vitest stílusú összesítő sor feldolgozása."""
    res = {"passed": 0, "failed": 0, "skipped": 0, "errors": 0}
    for key, pat in (("passed", r"(\d+) passed"), ("failed", r"(\d+) failed"),
                     ("skipped", r"(\d+) skipped"), ("errors", r"(\d+) errors?\b")):
        m = re.findall(pat, output)
        if m:
            res[key] = sum(int(x) for x in m)
    return res
