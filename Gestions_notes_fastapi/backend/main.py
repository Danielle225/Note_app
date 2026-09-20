from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.utils import get_openapi
from fastapi.responses import JSONResponse

from config import settings
from routers import auth_router, note_router, partage_router
from core.exceptions import (
    AuthenticationException,
    AuthorizationException,
    NotFoundException,
    ValidationException,
)


def custom_openapi(app: FastAPI):
    """Configuration personnalisée d'OpenAPI avec authentification Bearer"""
    if app.openapi_schema:
        return app.openapi_schema

    openapi_schema = get_openapi(
        title="API Notes",
        version="1.0.0",
        description="API de gestion des notes avec authentification JWT",
        routes=app.routes,
    )

    openapi_schema["components"]["securitySchemes"] = {
        "BearerAuth": {
            "type": "http",
            "scheme": "bearer",
            "bearerFormat": "JWT",
            "description": "Entrez le token JWT"
        }
    }

    app.openapi_schema = openapi_schema
    return app.openapi_schema


def create_application() -> FastAPI:
    """Création et configuration de l'application FastAPI"""

    app = FastAPI(
        title="Notes Management API",
        description="API de gestion de notes avec authentification, recherche et partage",
        version="1.0.0",
        docs_url="/docs" if settings.debug else None,
        redoc_url="/redoc" if settings.debug else None,
        openapi_tags=[
            {"name": "Authentication", "description": "Opérations d'authentification"},
            {"name": "Notes", "description": "Gestion des notes et recherche"},
            {"name": "Sharing", "description": "Partage de notes"}
        ]
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["POST", "GET", "PUT", "DELETE"],
        allow_headers=["*"],
        expose_headers=["*"]
    )

    app.include_router(
        auth_router.router,
        prefix="/api/v1/auth",
        tags=["Authentication"]
    )
    app.include_router(
        note_router.router,
        prefix="/api/v1/notes",
        tags=["Notes"]
    )
    app.include_router(
        partage_router.router,
        prefix="/api/v1/sharing",
        tags=["Sharing"]
    )

    app.openapi = lambda: custom_openapi(app)

    @app.exception_handler(ValidationException)
    async def validation_exception_handler(request: Request, exc: ValidationException):
        return JSONResponse(status_code=400, content={"detail": exc.args[0] if exc.args and isinstance(exc.args[0], dict) else str(exc)})

    @app.exception_handler(AuthenticationException)
    async def authentication_exception_handler(request: Request, exc: AuthenticationException):
        return JSONResponse(
            status_code=401,
            content={"detail": str(exc)},
            headers={"WWW-Authenticate": "Bearer"},
        )

    @app.exception_handler(AuthorizationException)
    async def authorization_exception_handler(request: Request, exc: AuthorizationException):
        return JSONResponse(status_code=403, content={"detail": str(exc)})

    @app.exception_handler(NotFoundException)
    async def not_found_exception_handler(request: Request, exc: NotFoundException):
        return JSONResponse(status_code=404, content={"detail": exc.args[0] if exc.args and isinstance(exc.args[0], dict) else str(exc)})

    return app


app = create_application()


@app.get("/", tags=["Root"])
def root():
    """Point d'entrée principal de l'API"""
    return {
        "message": "Notes Management API",
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs" if settings.debug else "Documentation disabled in production"
    }


@app.get("/health", tags=["Health"])
def health_check():
    """Vérification de l'état de santé de l'API"""
    return {
        "status": "healthy",
        "environment": settings.environment,
        "debug": settings.debug
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.debug,
        log_level="info"
    )