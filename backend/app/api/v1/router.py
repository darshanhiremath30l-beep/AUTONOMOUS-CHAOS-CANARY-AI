from fastapi import APIRouter
from backend.app.api.v1.endpoints.health import router as health_router
from backend.app.api.v1.endpoints.files import router as files_router
from backend.app.api.v1.endpoints.projects import router as projects_router
from backend.app.api.v1.endpoints.dashboard import router as dashboard_router
from backend.app.api.v1.endpoints.browser import router as browser_router
from backend.app.modules.ai.router import router as ai_router

api_router = APIRouter(prefix="/v1")
api_router.include_router(health_router)
api_router.include_router(files_router)
api_router.include_router(projects_router)
api_router.include_router(dashboard_router)
api_router.include_router(browser_router)
api_router.include_router(ai_router)

