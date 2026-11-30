
from sqlalchemy.orm import Session

from app import models, schemas

# CREATE
def create_transcription(
    db: Session,
    transcription: schemas.TranscriptionCreate
):
    db_transcription = models.Transcription(
        title=transcription.title,
        transcript_text=transcription.transcript_text,
        language=transcription.language
    )

    db.add(db_transcription)
    db.commit()
    db.refresh(db_transcription)

    return db_transcription

# READ ALL
def get_transcriptions(db: Session):
    return (
        db.query(models.Transcription)
        .order_by(models.Transcription.created_at.desc())
        .all()
    )

# READ ONE
def get_transcription(db: Session, transcription_id: int):
    return (
        db.query(models.Transcription)
        .filter(models.Transcription.id == transcription_id)
        .first()
    )

# UPDATE
def update_transcription(
    db: Session,
    transcription_id: int,
    transcription_data: schemas.TranscriptionUpdate
):
    db_transcription = get_transcription(db, transcription_id)

    if db_transcription is None:
        return None

    update_data = transcription_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(db_transcription, key, value)

    db.commit()
    db.refresh(db_transcription)

    return db_transcription

# DELETE
def delete_transcription(db: Session, transcription_id: int):
    db_transcription = get_transcription(db, transcription_id)

    if db_transcription is None:
        return None

    db.delete(db_transcription)
    db.commit()

    return db_transcription