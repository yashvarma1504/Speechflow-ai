
from datetime import datetime

from sqlalchemy import String, Text, DateTime, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Transcription(Base):

    # PostgreSQL table name
    __tablename__ = "transcriptions"

    # Unique ID for every transcription
    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    # Recording title
    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        default="Untitled transcription"
    )

    # Actual converted speech
    transcript_text: Mapped[str] = mapped_column(
        Text,
        nullable=False
    )

    # Language information
    language: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True
    )

    # Record creation time
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    # Record update time
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )
