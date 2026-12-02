"""Valódi Claude Code-végrehajtó elkülönített Docker-konténerben.

Biztonsági elvek:
- Minden futás friss klónt kap egy külön munkaterületen, saját munkaágon (ai/task-<id>-job-<id>).
- A konténer nem root, minden capability eldobva, no-new-privileges, CPU/RAM/PID-korlát.
- A .git könyvtár csak olvashatóan van csatolva → az ügynök nem írhat git hookot/konfigot,
  commitolni és pusholni csak a worker tud, a szabályzat-ellenőrzés után.
- A konténer csak a dedikált ügynökhálózatot látja (kimenet: AI Gateway + csomagtárolók), a Proxmoxot,
  a Mester ERP-t és a belső hálózatot nem.
- A tesztek hálózat nélkül futnak.
- A worker git-parancsai letiltott hookokkal futnak.
- Push kizárólag a munkaágra történik; a fő ágra csak a tulajdonos élesítési jóváhagyása után, PR-en át.
"""
import json
import os
import shutil
import subprocess
import time
from pathlib import Path

from ..config import get_settings
from .base import ExecutionRequest, ExecutionResult, TestResult, parse_test_summary

AGENT_ALLOWED_TOOLS = "Read,Edit,Write,Glob,Grep,Bash(pytest:*),Bash(python -m pytest:*),Bash(npm test:*)," \
                      "Bash(npm run:*),Bash(ruff:*),Bash(ls:*),Bash(cat:*)"
AGENT_DISALLOWED_TOOLS = "Bash(git push:*),Bash(curl:*),Bash(wget:*),Bash(ssh:*),WebFetch"

TASK_TEMPLATE = """# TŐZSDEROBOT 2.0 – Automatikus fejlesztési feladat #{task_id}

## Cím
{title}

## Utasítás
{prompt}

## Elfogadási feltételek
{acceptance}

## Kötelező keretek
- Kizárólag ezeken az útvonalakon módosíts: {paths}
- Ne módosíts titkokat, .env fájlokat, CI-konfigurációt vagy infrastruktúrát.
- Valós pénzes kereskedést engedélyező kódot ne írj (az első kiadás csak PAPER).
- Ne commitolj és ne pusholj – ezt a rendszer végzi az ellenőrzés után.
- Írj vagy frissíts automatizált teszteket.
- A végén írj magyar nyelvű fejlesztési jelentést ide: /out/REPORT.md
  (mit változtattál, miért, milyen teszteket futtattál, ismert korlátok, javasolt következő lépés).
"""


class DockerClaudeExecutor:
    def __init__(self):
        self.s = get_settings()

    # --- segédek ---------------------------------------------------------
    def _paths(self, req: ExecutionRequest) -> tuple[Path, Path, Path]:
        root = Path(self.s.workspace_root) / f"task-{req.task_id}-job-{req.job_id}"
        return root, root / "repo", root / "out"

    def _git(self, repo: Path, *args: str, check: bool = True) -> str:
        cmd = ["git", "-c", "core.hooksPath=/dev/null", "-c", "protocol.file.allow=never", "-C", str(repo), *args]
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
        if check and p.returncode != 0:
            raise RuntimeError(f"git {' '.join(args)} sikertelen: {p.stderr[-2000:]}")
        return p.stdout

    def _docker_base(self, repo: Path, network: str) -> list[str]:
        s = self.s
        return ["docker", "run", "--rm", "--network", network,
                "--cpus", s.runner_cpus, "--memory", s.runner_memory, "--pids-limit", "512",
                "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
                "--user", "1000:1000", "--tmpfs", "/tmp:rw,size=1g", "--tmpfs", "/home/agent:rw,size=1g",
                "-v", f"{repo}:/work", "-v", f"{repo / '.git'}:/work/.git:ro", "-w", "/work"]

    # --- 1. munkaterület + ügynök ---------------------------------------
    def prepare_and_run_agent(self, req: ExecutionRequest) -> ExecutionResult:
        if not self.s.repo_url:
            return ExecutionResult(success=False, error="TR_REPO_URL nincs beállítva.")
        root, repo, out = self._paths(req)
        if root.exists():
            shutil.rmtree(root)
        out.mkdir(parents=True)
        subprocess.run(["git", "-c", "core.hooksPath=/dev/null", "clone", "--depth", "50", "--branch",
                        req.base_branch, self.s.repo_url, str(repo)], check=True, capture_output=True,
                       text=True, timeout=600)
        self._git(repo, "checkout", "-b", req.work_branch)
        base_sha = self._git(repo, "rev-parse", "HEAD").strip()
        (root / "TASK.md").write_text(TASK_TEMPLATE.format(
            task_id=req.task_id, title=req.title, prompt=req.prompt,
            acceptance=req.acceptance_criteria or "-", paths=", ".join(req.allowed_paths) or "(lásd utasítás)"),
            encoding="utf-8")
        os.chmod(out, 0o777)

        cmd = self._docker_base(repo, self.s.runner_network) + [
            "-v", f"{root / 'TASK.md'}:/task/TASK.md:ro", "-v", f"{out}:/out",
            # Az ügynök a LiteLLM-en keresztül éri el az Anthropic API-t, saját virtuális kulccsal és kerettel.
            "-e", "ANTHROPIC_BASE_URL", "-e", "ANTHROPIC_AUTH_TOKEN", "-e", "HOME=/home/agent",
            self.s.runner_image,
            "sh", "-c", 'claude -p "$(cat /task/TASK.md)" --output-format json --max-turns 80 '
                        '--permission-mode acceptEdits '
                        f'--allowedTools "{AGENT_ALLOWED_TOOLS}" --disallowedTools "{AGENT_DISALLOWED_TOOLS}"',
        ]
        env = {**os.environ,
               "ANTHROPIC_BASE_URL": os.environ.get("TR_AGENT_ANTHROPIC_BASE_URL", ""),
               "ANTHROPIC_AUTH_TOKEN": os.environ.get("TR_AGENT_ANTHROPIC_TOKEN", "")}
        try:
            p = subprocess.run(cmd, capture_output=True, text=True, timeout=self.s.runner_timeout_s, env=env)
        except subprocess.TimeoutExpired:
            return ExecutionResult(success=False, error="Az ügynök túllépte az időkorlátot.")
        agent_out = p.stdout[-50000:]
        cost, is_error = 0.0, p.returncode != 0
        try:
            j = json.loads(p.stdout)
            cost = float(j.get("total_cost_usd") or 0.0)
            is_error = is_error or bool(j.get("is_error"))
        except (json.JSONDecodeError, ValueError):
            pass

        self._git(repo, "add", "-A")
        changed = [ln for ln in self._git(repo, "diff", "--cached", "--name-only", base_sha).splitlines() if ln]
        report_file = out / "REPORT.md"
        error = ""
        if is_error:
            error = p.stderr[-4000:] or "Az ügynök hibával állt le."
        elif not changed:
            error = "Az ügynök nem módosított egyetlen fájlt sem."
        return ExecutionResult(
            success=not is_error and bool(changed),
            changed_files=changed,
            diff_stat=self._git(repo, "diff", "--cached", "--stat", base_sha)[-20000:],
            diff_excerpt=self._git(repo, "diff", "--cached", base_sha)[:60000],
            agent_output=agent_out,
            report=report_file.read_text(encoding="utf-8")[:60000] if report_file.exists() else "",
            error=error,
            cost_usd=cost,
        )

    # --- 2. tesztek -------------------------------------------------------
    def run_tests(self, req: ExecutionRequest, result: ExecutionResult) -> TestResult:
        _, repo, _ = self._paths(req)
        cmd = self._docker_base(repo, "none") + [self.s.runner_image, "sh", "-c", self.s.test_command]
        t0 = time.time()
        try:
            p = subprocess.run(cmd, capture_output=True, text=True, timeout=1800)
            output, ok = (p.stdout + "\n" + p.stderr)[-60000:], p.returncode == 0
        except subprocess.TimeoutExpired:
            output, ok = "Időtúllépés a tesztek futtatásakor.", False
        summary = parse_test_summary(output)
        return TestResult(success=ok, duration_s=round(time.time() - t0, 2), command=self.s.test_command,
                          output=output, **summary)

    # --- 3. commit / push / takarítás --------------------------------------
    def finalize(self, req: ExecutionRequest, result: ExecutionResult, publish: bool) -> None:
        root, repo, _ = self._paths(req)
        try:
            if result.changed_files:
                self._git(repo, "-c", "user.name=TR2 AI-fejlesztő", "-c", "user.email=ai-dev@tozsderobot.local",
                          "commit", "-m", f"AI-feladat #{req.task_id}: {req.title}\n\nJob: {req.job_id}")
                result.commit_sha = self._git(repo, "rev-parse", "HEAD").strip()
            if publish and self.s.push_branches and result.commit_sha:
                if req.work_branch in ("main", "master", req.base_branch):
                    raise RuntimeError("Fő ágra push tilos.")
                self._git(repo, "push", "origin", f"HEAD:refs/heads/{req.work_branch}")
        finally:
            shutil.rmtree(root, ignore_errors=True)
