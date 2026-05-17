# 端口与 config/ports.env 保持一致
WEB_PORT ?= 3100
API_PORT ?= 8100

.PHONY: up down api web test e2e cleanup migrate dev fixture ports build-static deploy-cos

ports:
	@cat config/ports.env | grep -v '^#' | grep .

dev:
	bash start.sh

fixture:
	python3 scripts/generate_fixture.py

up:
	docker compose up -d

down:
	docker compose down

migrate:
	cd apps/api && . .venv/bin/activate && alembic upgrade head

api:
	cd apps/api && . .venv/bin/activate && uvicorn app.main:app --reload --port $(API_PORT)

web:
	cd apps/web && npm run dev -- -p $(WEB_PORT)

test:
	cd apps/api && . .venv/bin/activate && pytest -q

e2e:
	cd apps/web && npx playwright test

cleanup:
	cd apps/api && . .venv/bin/activate && python -m app.jobs.cleanup

build-static:
	cd apps/web && NEXT_STATIC_EXPORT=1 npm run build
	bash scripts/post-export-static.sh

deploy-cos:
	bash scripts/deploy-cos.sh
