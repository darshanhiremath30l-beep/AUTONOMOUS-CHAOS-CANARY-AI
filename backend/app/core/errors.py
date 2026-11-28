from fastapi import Request, status
from fastapi.responses import JSONResponse
from backend.app.core.logging import logger

class ChaosCanaryException(Exception):
    def __init__(self, message: str, status_code: int = status.HTTP_400_BAD_REQUEST, code: str = "ERROR"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


class NotFoundException(ChaosCanaryException):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message, status_code=status.HTTP_404_NOT_FOUND, code="NOT_FOUND")


class PermissionDeniedException(ChaosCanaryException):
    def __init__(self, message: str = "Permission denied"):
        super().__init__(message, status_code=status.HTTP_403_FORBIDDEN, code="FORBIDDEN")


class SecurityViolationException(ChaosCanaryException):
    def __init__(self, message: str = "Security validation failed"):
        super().__init__(message, status_code=status.HTTP_400_BAD_REQUEST, code="SECURITY_VIOLATION")


async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled exception on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "success": False,
            "code": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected error occurred. Please consult backend logs."
        }
    )


async def custom_exception_handler(request: Request, exc: ChaosCanaryException):
    logger.warning(f"Handled app exception on {request.method} {request.url.path}: {exc.code} - {exc.message}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "code": exc.code,
            "message": exc.message
        }
    )
