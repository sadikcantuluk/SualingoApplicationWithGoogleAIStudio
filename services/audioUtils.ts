
// Convert a Blob to a Base64 string
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Singleton AudioContext state for streaming
let streamCtx: AudioContext | null = null;
let nextStartTime = 0;
const activeSources: AudioBufferSourceNode[] = [];
let onAllAudioEnded: (() => void) | null = null;

const getStreamContext = (sampleRate = 24000) => {
  if (!streamCtx) {
    streamCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate });
  }
  return streamCtx;
};

/**
 * Resets the streaming audio state. 
 * Stops all currently playing sources and resets the time cursor.
 */
export const resetAudioState = async () => {
  activeSources.forEach(source => {
    try { source.stop(); } catch (e) {}
  });
  activeSources.length = 0;
  onAllAudioEnded = null;
  
  if (streamCtx) {
    if (streamCtx.state !== 'closed') {
      await streamCtx.close();
    }
    streamCtx = null;
  }
  nextStartTime = 0;
};

/**
 * Sets a callback to be called when all audio sources finish playing
 */
export const setOnAllAudioEnded = (callback: () => void) => {
  onAllAudioEnded = callback;
};

/**
 * Plays a chunk of Raw PCM audio (16-bit Little Endian, 24kHz).
 * Schedules it to play immediately after the previous chunk.
 * @param onStart Optional callback called when audio actually starts playing
 */
export const playPCMChunk = async (
  base64Data: string, 
  sampleRate = 24000,
  onStart?: () => void
) => {
  const ctx = getStreamContext(sampleRate);
  
  if (ctx.state === 'suspended') {
    await ctx.resume();
  }

  // 1. Decode Base64 to binary string
  const binaryString = window.atob(base64Data);
  const len = binaryString.length;
  
  // 2. Convert to Uint8Array then Int16Array
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  const dataInt16 = new Int16Array(bytes.buffer);

  // 3. Convert Int16 to Float32 (AudioBuffer)
  const audioBuffer = ctx.createBuffer(1, dataInt16.length, sampleRate);
  const channelData = audioBuffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
  }

  // 4. Create Source and Schedule
  const source = ctx.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(ctx.destination);
  
  // Track when this source ends
  source.onended = () => {
    const index = activeSources.indexOf(source);
    if (index > -1) activeSources.splice(index, 1);
    
    // Eğer tüm sesler bittiyse callback'i çağır
    if (activeSources.length === 0 && onAllAudioEnded) {
      onAllAudioEnded();
      onAllAudioEnded = null;
    }
  };

  // Ensure next chunk starts exactly where the last one ended
  // Use currentTime as a floor to prevent scheduling in the past
  const start = Math.max(nextStartTime, ctx.currentTime);
  source.start(start);
  
  // Call onStart callback when audio actually starts (for first chunk)
  if (onStart && activeSources.length === 0) {
    onStart();
  }
  
  nextStartTime = start + audioBuffer.duration;
  activeSources.push(source);
};

/**
 * Checks if audio is currently playing
 */
export const isAudioPlaying = (): boolean => {
  return activeSources.length > 0;
};

// Legacy function for single-file playback (used internally if needed, or by other parts)
export const playAudioData = async (base64Data: string): Promise<void> => {
    await resetAudioState();
    await playPCMChunk(base64Data);
};
