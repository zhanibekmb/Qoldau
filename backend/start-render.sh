#!/bin/sh
# Start command for the free Render demo service (render.yaml).
# Demo data is loaded by the "Seed demo database" GitHub Action, not here:
# a free instance is too slow to generate it on every cold start.
set -e
alembic upgrade head
python -m app.ml.restore_demo_artifacts
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-10000}"
