"""Központi konfiguráció. Minden titok környezeti változóból (vagy Docker secretből) jön."""
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="TR_", env_file=".env", extra="ignore")

    env: str = "development"  # development | test | production
    database_url: str = "sqlite:///./tozsderobot2.db"

    # Titkok – élesben kötelezően felülírandók (a startup ellenőrzi).
    secret_key: str = "dev-only-change-me"
    approval_signing_key: str = "dev-only-approval-key"
    # Fernet kulcs a TOTP-titkok titkosításához (base64, 32 bájt). Üresen hagyva dev módban generált.
    fernet_key: str = ""

    session_ttl_minutes: int = 8 * 60
    session_idle_minutes: int = 30
    cookie_secure: bool = False
    max_failed_logins: int = 5
    lockout_minutes: int = 15

    # Jóváhagyás érvényessége: ennyi időn belül el kell indulnia a feladatnak.
    approval_valid_hours: int = 24

    # AI Gateway (LiteLLM proxy, OpenAI-kompatibilis végpont)
    ai_gateway_mode: str = "fake"  # fake | litellm
    litellm_base_url: str = "http://litellm:4000"
    litellm_api_key: str = ""
    analysis_model: str = "openai-elemzo"
    ai_monthly_budget_usd: float = 50.0
    ai_request_timeout_s: float = 120.0

    # Claude Code végrehajtó
    executor_mode: str = "fake"  # fake | docker
    repo_url: str = ""  # a TŐZSDEROBOT 2.0 repó klónozási URL-je (deploy key-jel)
    workspace_root: str = "/var/lib/tozsderobot2/workspaces"
    runner_image: str = "tozsderobot2/claude-runner:latest"
    runner_network: str = "tr2_agent_net"
    runner_cpus: str = "2"
    runner_memory: str = "4g"
    runner_timeout_s: int = 3600
    test_command: str = "make test"
    push_branches: bool = False

    worker_poll_seconds: float = 3.0

    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])

    @property
    def is_production(self) -> bool:
        return self.env == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()


def validate_production(s: Settings) -> list[str]:
    """Éles indulás előtti kötelező ellenőrzések. Hibalistát ad vissza."""
    problems = []
    if not s.is_production:
        return problems
    for name in ("secret_key", "approval_signing_key"):
        v = getattr(s, name)
        if v.startswith("dev-only") or len(v) < 32:
            problems.append(f"TR_{name.upper()} nincs megfelelően beállítva (min. 32 karakter)")
    if not s.fernet_key:
        problems.append("TR_FERNET_KEY hiányzik")
    if not s.cookie_secure:
        problems.append("TR_COOKIE_SECURE=true szükséges élesben (HTTPS)")
    if s.database_url.startswith("sqlite"):
        problems.append("Élesben PostgreSQL szükséges")
    return problems
