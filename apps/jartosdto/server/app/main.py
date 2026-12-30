"""
JartosDTo — FastAPI Application Factory.

Root application with CORS, lifespan events, and router mounting.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, HTTPException
from fastapi.responses import JSONResponse
from app.owner import require_owner, local_rag_enabled

from app.api.router import api_router
from app.config import get_settings


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown lifecycle hooks."""
    settings = get_settings()

    print(f"🚀 {settings.app_name} API server started")
    yield
    print(f"🛑 {settings.app_name} API server shutting down")


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        description="Unified AI Chat Platform — Multi-Model, RAG, Multimodal, Code Sandbox",
        version="0.1.0",
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
        lifespan=lifespan,
    )

    # Same-origin owner UI only. Reject before parsing upload bodies or contacting providers.
    @app.middleware("http")
    async def owner_boundary(request: Request, call_next):
        if request.url.path != "/health":
            try:
                require_owner(request)
            except HTTPException as error:
                return JSONResponse({"detail": error.detail}, status_code=error.status_code, headers={"Cache-Control":"no-store"})
        if request.url.path == '/api/v1/documents/upload':
            try: length = int(request.headers.get('content-length','0'))
            except ValueError: length = 0
            if length <= 0 or length > 21*1024*1024:
                return JSONResponse({'detail':'Carga invalida o demasiado grande'},status_code=413,headers={'Cache-Control':'no-store'})
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/v1/owner/status")
    async def owner_status():
        return {"owner": True, "rag": local_rag_enabled(), "web_search": False,
                "sandbox": False, "conversations": "browser-local",
                "rag_engine": "minilm-onnx-sqlite" if local_rag_enabled() else None}

    # Mount API router
    app.include_router(api_router, prefix="/api/v1")

    @app.get("/health")
    async def health_check():
        """Health check endpoint."""
        return {"status": "healthy", "service": settings.app_name}

    return app


app = create_app()
