from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.app.core.config import settings
from backend.app.database.session import get_db, get_database_backend
from backend.app.modules.ai.service import AIService

router = APIRouter(tags=["Health & Diagnostics"])
ai_service = AIService()

@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    db_status = "connected"
    try:
        bind = db.get_bind()
        db_backend = bind.dialect.name if bind is not None else get_database_backend()
    except Exception:
        db_backend = get_database_backend()
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"unhealthy: {type(e).__name__}"

    ai_status = ai_service.get_status()

    return {
        "status": "healthy" if db_status == "connected" else "degraded",
        "app_name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "environment": settings.APP_ENV,
        "database": db_status,
        "database_backend": db_backend,
        "ai_provider": {
            "name": ai_status["provider"],
            "configured": ai_status["is_configured"],
            "model": ai_status["model"]
        }
    }
