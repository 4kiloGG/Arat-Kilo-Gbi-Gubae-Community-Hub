"""FastAPI application factory and health endpoint."""

import logging

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.admin.router import router as admin_router
from app.auth.router import router as auth_router
from app.bible_study.router import router as bible_study_router
from app.core.config import get_settings
from app.volunteering.router import router as volunteering_router

logger = logging.getLogger(__name__)


def create_app() -> FastAPI:
    settings = get_settings()
    application = FastAPI(
        title="Arat Kilo Gibi Gubae API",
        version="1.0.0",
        openapi_url="/api/v1/openapi.json",
        docs_url="/api/v1/docs",
        redoc_url="/api/v1/redoc",
    )
    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )
    application.include_router(auth_router, prefix="/api/v1")
    application.include_router(bible_study_router, prefix="/api/v1")
    application.include_router(volunteering_router, prefix="/api/v1")
    application.include_router(admin_router, prefix="/api/v1")

    @application.exception_handler(HTTPException)
    async def http_problem(request: Request, error: HTTPException) -> JSONResponse:
        title = "Not Found" if error.status_code == 404 else "Request Failed"
        return JSONResponse(
            status_code=error.status_code,
            media_type="application/problem+json",
            content={
                "type": "about:blank",
                "title": title,
                "status": error.status_code,
                "detail": str(error.detail),
                "instance": request.url.path,
            },
            headers=error.headers,
        )

    @application.exception_handler(RequestValidationError)
    async def validation_problem(request: Request, error: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            media_type="application/problem+json",
            content={
                "type": "about:blank",
                "title": "Validation Error",
                "status": 422,
                "detail": "One or more request fields are invalid.",
                "instance": request.url.path,
                "errors": [
                    {"field": ".".join(str(part) for part in issue["loc"]), "message": issue["msg"]}
                    for issue in error.errors()
                ],
            },
        )

    @application.exception_handler(Exception)
    async def unexpected_problem(request: Request, error: Exception) -> JSONResponse:
        logger.error(
            "Unhandled API exception for %s",
            request.url.path,
            exc_info=(type(error), error, error.__traceback__),
        )
        return JSONResponse(
            status_code=500,
            media_type="application/problem+json",
            content={
                "type": "about:blank",
                "title": "Internal Server Error",
                "status": 500,
                "detail": "An unexpected error occurred.",
                "instance": request.url.path,
            },
        )

    @application.get("/api/v1/health", tags=["System"], operation_id="getHealth")
    def health() -> dict[str, str]:
        return {"status": "ok", "version": application.version}

    return application


app = create_app()
