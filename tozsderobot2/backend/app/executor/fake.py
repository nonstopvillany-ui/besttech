"""Szimulált végrehajtó fejlesztéshez és automatizált tesztekhez. Nem hív Claude Code-ot.

Vezérlő jelölők a feladat utasításában (csak tesztekhez):
  [FAIL_TESTS]      – a tesztek megbuknak
  [AGENT_ERROR]     – az ügynök hibával áll le
  [TOUCH:út/fájl]   – a megadott fájl „módosul"
"""
import hashlib
import re

from .base import ExecutionRequest, ExecutionResult, TestResult


class FakeExecutor:
    def prepare_and_run_agent(self, req: ExecutionRequest) -> ExecutionResult:
        if "[AGENT_ERROR]" in req.prompt:
            return ExecutionResult(success=False, error="Szimulált ügynökhiba", agent_output="error")
        touched = re.findall(r"\[TOUCH:([^\]]+)\]", req.prompt)
        if not touched:
            base = (req.allowed_paths[0].rstrip("*").rstrip("/") if req.allowed_paths else "docs")
            touched = [f"{base}/feladat_{req.task_id}.md"]
        sha = hashlib.sha1(f"{req.task_id}-{req.job_id}".encode()).hexdigest()
        return ExecutionResult(
            success=True, commit_sha=sha, changed_files=touched,
            diff_stat="\n".join(f" {f} | 10 ++++++++++" for f in touched),
            diff_excerpt="\n".join(f"+++ b/{f}\n+# szimulált módosítás" for f in touched),
            agent_output='{"result": "ok", "simulated": true}',
            report=f"# Fejlesztési jelentés (szimulált)\n\nFeladat: {req.title}\n\n"
                   f"Módosított fájlok: {', '.join(touched)}\n",
        )

    def run_tests(self, req: ExecutionRequest, result: ExecutionResult) -> TestResult:
        if "[FAIL_TESTS]" in req.prompt:
            return TestResult(success=False, passed=10, failed=2, duration_s=1.2, command="fake",
                              output="FAILED tests/test_x.py::test_a\n10 passed, 2 failed in 1.20s")
        return TestResult(success=True, passed=12, duration_s=1.1, command="fake",
                          output="12 passed in 1.10s")

    def finalize(self, req: ExecutionRequest, result: ExecutionResult, publish: bool) -> None:
        return None
