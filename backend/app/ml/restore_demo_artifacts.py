"""Demo hosting only: recreate classifier files that a restart wiped.

Free hosting (Render free plan) has no persistent disk, so the version files written by
`python -m app.seed --demo` or by retraining disappear on every restart while the registry rows
stay in the database. Without the files the AI Models page cannot roll back (US18).
This copies the shipped classifier under each missing version's name, so activation and rollback
keep working on the demo. The metrics shown for a version still come from the registry.

Usage: python -m app.ml.restore_demo_artifacts   (called from start-render.sh)
"""
import joblib

from ..db import SessionLocal
from ..models import ModelRegistry
from . import classifier, training


def main() -> None:
    db = SessionLocal()
    try:
        rows = (db.query(ModelRegistry)
                .filter(ModelRegistry.model_type == training.CLASSIFIER, ModelRegistry.artifact_path.isnot(None))
                .all())
        missing = [r for r in rows if not (training.artifact_dir() / r.artifact_path).exists()]
        if not missing:
            return
        blob = joblib.load(classifier.model_path()) if classifier.model_path().exists() else None
        if blob is None:
            classifier.load_or_train()  # trains and saves the default model
            blob = joblib.load(classifier.model_path())
        for r in missing:
            path = training.artifact_dir() / r.artifact_path
            path.parent.mkdir(parents=True, exist_ok=True)
            joblib.dump({**blob, "version": r.version}, path)
        print(f"Restored demo model files: {', '.join(r.version for r in missing)}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
