"""TŐZSDEROBOT 2.0 – Admin és AI-fejlesztési központ API."""
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .config import get_settings, validate_production
from .routers import admin, auth, tasks

log = logging.getLogger("tr2")


def create_app() -> FastAPI:
    s = get_settings()
    problems = validate_production(s)
    if problems:
        raise RuntimeError("Éles indítás megtagadva:\n- " + "\n- ".join(problems))
    app = FastAPI(title="TŐZSDEROBOT 2.0 – Fejlesztési központ", version="0.1.0",
                  docs_url=None if s.is_production else "/api/docs", redoc_url=None, openapi_url=
                  None if s.is_production else "/api/openapi.json")
    if not s.is_production:
        app.add_middleware(CORSMiddleware, allow_origins=s.cors_origins, allow_credentials=True,
                           allow_methods=["*"], allow_headers=["*"])

    @app.middleware("http")
    async def security_headers(request: Request, call_next):
        resp = await call_next(request)
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("X-Frame-Options", "DENY")
        resp.headers.setdefault("Referrer-Policy", "no-referrer")
        resp.headers.setdefault("Cache-Control", "no-store")
        return resp

    @app.exception_handler(Exception)
    async def unhandled(request: Request, exc: Exception):
        log.exception("Kezeletlen hiba: %s", request.url.path)
        return JSONResponse({"detail": "Belső hiba történt. A részletek a szervernaplóban."}, status_code=500)

    @app.get("/api/health")
    def health():
        return {"status": "ok", "version": "0.1.0", "paper_only": True}

    app.include_router(auth.router)
    app.include_router(tasks.router)
    app.include_router(admin.router)
    return app


app = create_app()
