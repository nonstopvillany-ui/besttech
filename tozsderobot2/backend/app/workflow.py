"""Fejlesztési feladatok állapotgépe."""
from sqlalchemy.orm import Session

from .models import DevTask, TaskEvent
from .models import TaskStatus as S

STATUS_LABELS_HU = {
    S.DRAFT: "Piszkozat",
    S.ANALYZING: "Elemzés alatt",
    S.AWAITING_APPROVAL: "Jóváhagyásra vár",
    S.APPROVED: "Jóváhagyva",
    S.QUEUED: "Várakozik",
    S.RUNNING: "Folyamatban",
    S.TESTING: "Tesztelés alatt",
    S.DONE: "Elkészült",
    S.FAILED: "Sikertelen",
    S.AWAITING_DEPLOY: "Élesítésre vár",
    S.CLOSED: "Lezárva",
}

TRANSITIONS: dict[str, set[str]] = {
    S.DRAFT: {S.ANALYZING, S.AWAITING_APPROVAL, S.CLOSED},
    S.ANALYZING: {S.DRAFT, S.AWAITING_APPROVAL, S.CLOSED},
    S.AWAITING_APPROVAL: {S.DRAFT, S.ANALYZING, S.APPROVED, S.CLOSED},
    S.APPROVED: {S.QUEUED, S.DRAFT, S.AWAITING_APPROVAL, S.CLOSED},
    S.QUEUED: {S.RUNNING, S.APPROVED, S.AWAITING_APPROVAL, S.CLOSED},
    S.RUNNING: {S.TESTING, S.FAILED},
    S.TESTING: {S.DONE, S.FAILED},
    S.DONE: {S.AWAITING_DEPLOY, S.DRAFT, S.CLOSED},
    S.FAILED: {S.DRAFT, S.AWAITING_APPROVAL, S.CLOSED},
    S.AWAITING_DEPLOY: {S.CLOSED, S.DONE, S.DRAFT},
    S.CLOSED: set(),
}

# Ezekben az állapotokban szerkeszthető a feladat specifikációja.
EDITABLE = {S.DRAFT, S.ANALYZING, S.AWAITING_APPROVAL, S.APPROVED, S.FAILED, S.DONE}


class TransitionError(ValueError):
    pass


def can_transition(cur: str, new: str) -> bool:
    return new in TRANSITIONS.get(cur, set())


def transition(db: Session, task: DevTask, new: str, actor: str, note: str = "") -> None:
    if not can_transition(task.status, new):
        raise TransitionError(
            f"Nem engedélyezett állapotváltás: {STATUS_LABELS_HU[task.status]} → {STATUS_LABELS_HU[S(new)]}")
    db.add(TaskEvent(task_id=task.id, from_status=task.status, to_status=new, actor=actor, note=note))
    task.status = new


def event(db: Session, task: DevTask, actor: str, note: str) -> None:
    db.add(TaskEvent(task_id=task.id, from_status=task.status, to_status=task.status, actor=actor, note=note))
