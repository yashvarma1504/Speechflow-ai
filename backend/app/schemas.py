
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, model_validator


# Common validation settings
class BaseSchema(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)


# Used when creating a transcription
class TranscriptionCreate(BaseSchema):
    title: str = Field(
        default="Untitled transcription",
        min_length=1,
        max_length=255
    )

    transcript_text: str = Field(
        min_length=1,
        max_length=100000
    )

    language: str | None = Field(
        default=None,
        max_length=50
    )


# Used when updating a transcription
class TranscriptionUpdate(BaseSchema):
    title: str | None = Field(
        default=None,
        min_length=1,
        max_length=255
    )

    transcript_text: str | None = Field(
        default=None,
        min_length=1,
        max_length=100000
    )

    language: str | None = Field(
        default=None,
        max_length=50
    )

    @model_validator(mode="after")
    def validate_update_fields(self):
        if "title" in self.model_fields_set and self.title is None:
            raise ValueError("Title cannot be null")

        if "transcript_text" in self.model_fields_set and self.transcript_text is None:
            raise ValueError("Transcript cannot be null")

        if not self.model_fields_set:
            raise ValueError("At least one field must be provided for update")

        return self


# Used when returning a transcription
class TranscriptionResponse(BaseModel):
    id: int
    title: str
    transcript_text: str
    language: str | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
