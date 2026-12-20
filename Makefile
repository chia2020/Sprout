.PHONY: api web migrate test lint import-library dev
api:
	cd backend && uvicorn app.main:app --reload
web:
	npm run dev
migrate:
	cd backend && alembic upgrade head
test:
	cd backend && pytest
lint:
	cd backend && ruff check app tools tests
	npm run build
import-library:
	cd backend && python -m tools.import_library
dev:
	@echo 'Start Supabase with the CLI, then run make api and make web in separate terminals.'
