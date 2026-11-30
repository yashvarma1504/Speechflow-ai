
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app import crud, schemas

router = APIRouter(
    prefix="/transcriptions",
    tags=["Transcriptions"]
)

# CREATE: Save transcription
@router.post("/", response_model=schemas.TranscriptionResponse)
def create_transcription(
    transcription: schemas.TranscriptionCreate,
    db: Session = Depends(get_db)
):
    return crud.create_transcription(db, transcription)

# READ ALL: Get transcription history
@router.get("/", response_model=list[schemas.TranscriptionResponse])
def read_transcriptions(
    db: Session = Depends(get_db)
):
    return crud.get_transcriptions(db)

# READ ONE: Get a specific transcription
@router.get("/{transcription_id}", response_model=schemas.TranscriptionResponse)
def read_transcription(
    transcription_id: int,
    db: Session = Depends(get_db)
):
    transcription = crud.get_transcription(db, transcription_id)

    if transcription is None:
        raise HTTPException(
            status_code=404,
            detail="Transcription not found"
        )

    return transcription

# UPDATE: Edit transcription
@router.put("/{transcription_id}", response_model=schemas.TranscriptionResponse)
def update_transcription(
    transcription_id: int,
    transcription_data: schemas.TranscriptionUpdate,
    db: Session = Depends(get_db)
):
    transcription = crud.update_transcription(
        db,
        transcription_id,
        transcription_data
    )

    if transcription is None:
        raise HTTPException(
            status_code=404,
            detail="Transcription not found"
        )

    return transcription

# DELETE: Remove transcription
@router.delete("/{transcription_id}")
def remove_transcription(
    transcription_id: int,
    db: Session = Depends(get_db)
):
    transcription = crud.delete_transcription(db, transcription_id)

    if transcription is None:
        raise HTTPException(
            status_code=404,
            detail="Transcription not found"
        )

    return {
        "message": "Transcription deleted successfully",
        "id": transcription_id
    }