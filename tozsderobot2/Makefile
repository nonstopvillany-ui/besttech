.PHONY: test lint backend-test frontend-test up down migrate owner runner-image

test: backend-test frontend-test

backend-test:
	cd backend && python -m pytest

frontend-test:
	cd frontend && npm run typecheck && npm test

lint:
	cd backend && ruff check app tests

up:
	docker compose up -d --build

down:
	docker compose down

migrate:
	docker compose run --rm migrate

owner:
	docker compose run --rm api python -m app.cli create-owner $(USER_NAME)

runner-image:
	docker build -t tozsderobot2/claude-runner:latest infra/claude-runner
