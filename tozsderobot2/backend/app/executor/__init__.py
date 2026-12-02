from .base import ExecutionRequest, ExecutionResult, Executor, TestResult


def get_executor(mode: str | None = None) -> Executor:
    from ..config import get_settings
    mode = mode or get_settings().executor_mode
    if mode == "fake":
        from .fake import FakeExecutor
        return FakeExecutor()
    if mode == "docker":
        from .docker_claude import DockerClaudeExecutor
        return DockerClaudeExecutor()
    raise ValueError(f"Ismeretlen végrehajtó mód: {mode}")


__all__ = ["ExecutionRequest", "ExecutionResult", "Executor", "TestResult", "get_executor"]
