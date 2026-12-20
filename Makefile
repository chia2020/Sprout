.PHONY: api web migrate test lint import-library dev
api:
	cd backend && uvicorn app.main:app --reload
web:
	cd ui_for_now && pnpm dev
migrate:
	cd backend && alembic upgrade head
test:
	cd backend && pytest
lint:
	cd backend && ruff check app tools tests
	cd ui_for_now && pnpm build
import-library:
	cd backend && python -m tools.import_library
dev:
	@echo 'Start Supabase with the CLI, then run make api and make web in separate terminals.'
