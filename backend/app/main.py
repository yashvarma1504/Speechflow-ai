
import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.database import Base, engine
from app.models import Transcription
from app.routes.history import router as history_router
from app.routes.transcription import router as transcription_router


# Configure application logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# Database startup and shutdown
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting SpeechFlow AI backend")

    try:
        Base.metadata.create_all(bind=engine)
        logger.info("Database tables initialized successfully")
    except SQLAlchemyError:
        logger.exception("Database initialization failed")
        raise

    yield

    engine.dispose()
    logger.info("SpeechFlow AI backend stopped")


# Create FastAPI application
app = FastAPI(
    title="SpeechFlow AI",
    description="Real-time multilingual speech-to-text application",
    version="1.0.0",
    lifespan=lifespan
)


# Configure CORS
frontend_origins = os.getenv(
    "FRONTEND_URL",
    "http://localhost:5173"
)

allowed_origins = [
    origin.strip()
    for origin in frontend_origins.split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Centralized database error handling
@app.exception_handler(SQLAlchemyError)
async def database_exception_handler(
    request: Request,
    exc: SQLAlchemyError
):
    logger.exception("Database error on %s", request.url.path)

    return JSONResponse(
        status_code=503,
        content={
            "detail": "A database error occurred. Please try again later."
        }
    )


# Centralized unexpected error handling
@app.exception_handler(Exception)
async def general_exception_handler(
    request: Request,
    exc: Exception
):
    logger.exception("Unexpected error on %s", request.url.path)

    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred."
        }
    )


# Register API routes
app.include_router(history_router)
app.include_router(transcription_router)


# Root endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to SpeechFlow AI",
        "status": "Backend is running"
    }


# Health check endpoint
@app.get("/health")
def health_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "healthy",
            "database": "connected"
        }

    except SQLAlchemyError:
        logger.exception("Health check failed: database unavailable")

        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "database": "disconnected"
            }
        )
