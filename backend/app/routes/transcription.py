import asyncio
import logging

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from google.genai import types

from app.services.gemini_service import (
    client,
    MODEL_NAME,
    build_transcription_config,
)

router = APIRouter()
logger = logging.getLogger(__name__)


@router.websocket("/ws/transcribe")
async def transcribe_audio(websocket: WebSocket):
    await websocket.accept()

    selected_language = websocket.query_params.get("language", "English")
    config = build_transcription_config(selected_language)

    logger.info("Starting transcription in language: %s", selected_language)

    try:
        async with client.aio.live.connect(
            model=MODEL_NAME,
            config=config
        ) as session:

            async def send_audio():
                while True:
                    audio_chunk = await websocket.receive_bytes()

                    await session.send_realtime_input(
                        audio=types.Blob(
                            data=audio_chunk,
                            mime_type="audio/pcm;rate=16000"
                        )
                    )

            async def receive_transcription():
                while True:
                    async for response in session.receive():
                        content = response.server_content

                        if content is None:
                            continue

                        interim = content.interim_input_transcription
                        final = content.input_transcription

                        if interim and interim.text:
                            await websocket.send_json({
                                "type": "interim",
                                "text": interim.text
                            })

                        if final and final.text:
                            await websocket.send_json({
                                "type": "final",
                                "text": final.text
                            })

            sender = asyncio.create_task(send_audio())
            receiver = asyncio.create_task(receive_transcription())

            done, pending = await asyncio.wait(
                [sender, receiver],
                return_when=asyncio.FIRST_COMPLETED
            )

            for task in pending:
                task.cancel()

            await asyncio.gather(*pending, return_exceptions=True)

            for task in done:
                if not task.cancelled():
                    exception = task.exception()
                    if exception:
                        raise exception

    except WebSocketDisconnect:
        logger.info("User disconnected from transcription")

    except Exception:
        logger.exception("Transcription WebSocket error")

        try:
            await websocket.close(code=1011)
        except Exception:
            pass