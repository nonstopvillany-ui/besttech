"""AI API Gateway kliens.

Minden nyelvimodell-hívás a saját üzemeltetésű LiteLLM proxyn keresztül megy (OpenAI-kompatibilis API).
Itt történik: havi költségkeret-ellenőrzés, költség- és tokenmérés, hibanaplózás.
Az OpenAI kimenete MINDIG csak javaslat – jóváhagyásnak sosem minősül.
"""
import json
import re
from datetime import UTC, datetime

import httpx
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .config import get_settings
from .models import AiUsage, DevTask, Job


class BudgetExceeded(RuntimeError):
    pass


class GatewayError(RuntimeError):
    pass


def month_start(now: datetime | None = None) -> datetime:
    now = now or datetime.now(UTC)
    return now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def month_spend(db: Session, provider: str | None = None) -> float:
    q = select(func.coalesce(func.sum(AiUsage.cost_usd), 0.0)).where(AiUsage.ts >= month_start())
    if provider:
        q = q.where(AiUsage.provider == provider)
    return float(db.execute(q).scalar_one())


def _fake_completion(messages: list[dict]) -> dict:
    """Determinisztikus helyettesítő fejlesztéshez és tesztekhez (nem hív külső API-t)."""
    user = messages[-1]["content"]
    title = re.search(r"Cím: (.*)", user)
    content = json.dumps({
        "summary": f"[TESZT-ELEMZÉS] {title.group(1) if title else 'feladat'} – automatikusan generált minta.",
        "prompt": "Valósítsd meg a leírt változtatást a megadott útvonalakon belül, írj hozzá automatizált "
                  "teszteket, és készíts rövid magyar nyelvű jelentést a módosításokról.",
        "acceptance_criteria": "- Minden meglévő és új teszt sikeres\n- A módosítás dokumentálva van",
        "suggested_risk": "medium",
        "suggested_paths": [],
        "risks": ["Ez egy offline tesztválasz, nem valódi AI-elemzés."],
        "questions": [],
    }, ensure_ascii=False)
    return {"content": content, "prompt_tokens": 100, "completion_tokens": 80, "cost": 0.0, "model": "fake"}


def _litellm_completion(messages: list[dict], model: str) -> dict:
    s = get_settings()
    try:
        r = httpx.post(
            f"{s.litellm_base_url.rstrip('/')}/v1/chat/completions",
            headers={"Authorization": f"Bearer {s.litellm_api_key}"},
            json={"model": model, "messages": messages, "temperature": 0.2,
                  "response_format": {"type": "json_object"}},
            timeout=s.ai_request_timeout_s,
        )
    except httpx.HTTPError as e:
        raise GatewayError(f"Az AI Gateway nem érhető el: {e}") from e
    if r.status_code >= 400:
        raise GatewayError(f"AI Gateway hiba ({r.status_code}): {r.text[:500]}")
    data = r.json()
    usage = data.get("usage") or {}
    cost = r.headers.get("x-litellm-response-cost")
    return {
        "content": data["choices"][0]["message"]["content"],
        "prompt_tokens": int(usage.get("prompt_tokens", 0)),
        "completion_tokens": int(usage.get("completion_tokens", 0)),
        "cost": float(cost) if cost else 0.0,
        "model": data.get("model", model),
    }


def chat(db: Session, messages: list[dict], purpose: str, task_id: int | None = None) -> dict:
    s = get_settings()
    spent = month_spend(db)
    if spent >= s.ai_monthly_budget_usd:
        raise BudgetExceeded(
            f"A havi AI-költségkeret elfogyott ({spent:.2f} / {s.ai_monthly_budget_usd:.2f} USD).")
    try:
        res = _fake_completion(messages) if s.ai_gateway_mode == "fake" else \
            _litellm_completion(messages, s.analysis_model)
    except GatewayError as e:
        db.add(AiUsage(provider="openai", model=s.analysis_model, purpose=purpose, success=False,
                       error=str(e)[:2000], task_id=task_id))
        db.commit()
        raise
    db.add(AiUsage(provider="openai", model=res["model"], purpose=purpose, prompt_tokens=res["prompt_tokens"],
                   completion_tokens=res["completion_tokens"], cost_usd=res["cost"], task_id=task_id))
    db.commit()
    return res


def _parse_json(content: str) -> dict:
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        m = re.search(r"\{.*\}", content, re.S)
        if m:
            return json.loads(m.group(0))
        raise


TASK_SPEC_SYSTEM = """Te a TŐZSDEROBOT 2.0 projekt fejlesztéstervezője vagy.
A tulajdonos fejlesztési kérését alakítsd egyértelmű, ellenőrizhető Claude Code-feladattá.
Szabályok:
- A rendszer első kiadása kizárólag PAPER (virtuális) kereskedést támogat; valós pénzes kereskedést ne javasolj.
- Előbb a biztonságos fejlesztési platform, utána a kereskedési rendszer.
- A feladat legyen kicsi, tesztelhető, és maradjon a megadott útvonalakon belül.
- Te csak javaslatot teszel. Jóváhagyni kizárólag a tulajdonos tud, MFA-val.
Válaszolj KIZÁRÓLAG JSON objektummal, magyarul, ezekkel a kulcsokkal:
summary (string), prompt (string – a Claude Code-nak szóló pontos utasítás),
acceptance_criteria (string, felsorolás), suggested_risk (low|medium|high|critical),
suggested_paths (string lista), risks (string lista), questions (string lista)."""


def analyze_task(db: Session, task: DevTask) -> tuple[dict, float, str]:
    user = (f"Cím: {task.title}\nLeírás:\n{task.description}\n\nJelenlegi utasítás-tervezet:\n{task.prompt}\n\n"
            f"Elfogadási feltételek:\n{task.acceptance_criteria}\n\nKockázati szint: {task.risk_level}\n"
            f"Engedélyezett útvonalak: {', '.join(task.allowed_paths or []) or '(nincs megadva)'}")
    res = chat(db, [{"role": "system", "content": TASK_SPEC_SYSTEM}, {"role": "user", "content": user}],
               purpose="task_analysis", task_id=task.id)
    out = _parse_json(res["content"])
    clean = {
        "summary": str(out.get("summary", ""))[:4000],
        "prompt": str(out.get("prompt", ""))[:20000],
        "acceptance_criteria": str(out.get("acceptance_criteria", ""))[:4000],
        "suggested_risk": out.get("suggested_risk") if out.get("suggested_risk") in
        ("low", "medium", "high", "critical") else "medium",
        "suggested_paths": [str(p)[:200] for p in (out.get("suggested_paths") or [])][:30],
        "risks": [str(r)[:500] for r in (out.get("risks") or [])][:20],
        "questions": [str(q)[:500] for q in (out.get("questions") or [])][:20],
    }
    return clean, res["cost"], res["model"]


REPORT_SYSTEM = """Te a TŐZSDEROBOT 2.0 tesztjelentés-elemzője vagy. Értelmezd a Claude Code-futás eredményét
és a teszteket a tulajdonos számára, magyarul, röviden. Válaszolj KIZÁRÓLAG JSON-nal:
summary (string), problems (string lista), recommendation (string), next_step (string)."""


def analyze_job(db: Session, task: DevTask, job: Job, test_output: str) -> tuple[dict, float, str]:
    user = (f"Feladat: {task.title}\nÁllapot: {job.status}\nMódosított fájlok: {', '.join(job.changed_files)}\n"
            f"Szabálysértések: {job.policy_violations}\nHiba: {job.error}\n\nTesztkimenet (vége):\n"
            f"{test_output[-6000:]}\n\nÜgynökjelentés (vége):\n{job.report[-4000:]}")
    res = chat(db, [{"role": "system", "content": REPORT_SYSTEM}, {"role": "user", "content": user}],
               purpose="job_report_analysis", task_id=task.id)
    try:
        out = _parse_json(res["content"])
    except json.JSONDecodeError:
        out = {"summary": res["content"][:4000]}
    return out, res["cost"], res["model"]
