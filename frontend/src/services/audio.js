
export async function startMicrophone(websocket) {
  // Request microphone permission
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      echoCancellation: true,
      noiseSuppression: true
    }
  });

  // Create audio context at 16 kHz
  const audioContext = new AudioContext({
    sampleRate: 16000
  });

  await audioContext.resume();

  const source = audioContext.createMediaStreamSource(stream);

  // Capture audio in small chunks
  const processor = audioContext.createScriptProcessor(
    4096,
    1,
    1
  );

  processor.onaudioprocess = (event) => {
    if (websocket.readyState !== WebSocket.OPEN) return;

    const audioData = event.inputBuffer.getChannelData(0);

    // Convert Float32 audio to 16-bit PCM
    const pcmData = new Int16Array(audioData.length);

    for (let i = 0; i < audioData.length; i++) {
      const sample = Math.max(-1, Math.min(1, audioData[i]));
      pcmData[i] = sample < 0
        ? sample * 32768
        : sample * 32767;
    }

    // Send audio to the backend
    websocket.send(pcmData.buffer);
  };

  source.connect(processor);
  processor.connect(audioContext.destination);

  // Return cleanup function to stop recording
  return async () => {
    processor.disconnect();
    source.disconnect();
    stream.getTracks().forEach((track) => track.stop());
    await audioContext.close();
  };
}
