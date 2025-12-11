import { getSocketIO } from '../websocket/socketHandler'
import { transcribeAudio } from './whisperService'

const audioBuffers: Map<string, Buffer[]> = new Map()
const socketMetadata: Map<string, { format: string; sampleRate?: number }> = new Map()

export async function processAudioChunk(
  socketId: string,
  audioBase64: string,
  format: string,
  sampleRate?: number
): Promise<void> {
  try {
    // Convert base64 to buffer
    const audioBuffer = Buffer.from(audioBase64, 'base64')
    
    // Store chunk for this socket
    if (!audioBuffers.has(socketId)) {
      audioBuffers.set(socketId, [])
    }
    audioBuffers.get(socketId)!.push(audioBuffer)
    
    // Store metadata for this socket
    socketMetadata.set(socketId, { format, sampleRate })

    const chunks = audioBuffers.get(socketId)!
    console.log(`📊 Accumulated ${chunks.length} chunks for socket ${socketId}`)
    
    if (chunks.length >= 4) {
      console.log(`🔄 Processing ${chunks.length} accumulated chunks...`)
      await processAccumulatedAudio(socketId, chunks)
      audioBuffers.set(socketId, [])
    }
  } catch (error: any) {
    console.error('Error processing audio chunk:', error)
    const io = getSocketIO()
    if (io) {
      io.to(socketId).emit('transcription-error', {
        error: error.message || 'Failed to process audio chunk',
      })
    }
  }
}

export async function finalizeTranscription(socketId: string): Promise<string | null> {
  try {
    const chunks = audioBuffers.get(socketId)
    if (!chunks || chunks.length === 0) {
      return null
    }

    // Process remaining audio
    const transcription = await processAccumulatedAudio(socketId, chunks)
    audioBuffers.delete(socketId)
    socketMetadata.delete(socketId)
    
    return transcription
  } catch (error: any) {
    console.error('Error finalizing transcription:', error)
    return null
  }
}

async function processAccumulatedAudio(
  socketId: string,
  chunks: Buffer[]
): Promise<string | null> {
  try {
    // Combine all chunks
    const combinedBuffer = Buffer.concat(chunks)
    
    if (combinedBuffer.length === 0) {
      return null
    }

    console.log('Processing audio chunks:', { size: combinedBuffer.length, chunks: chunks.length })

    const metadata = socketMetadata.get(socketId)
    if (!metadata) {
      console.error('No metadata found for socket:', socketId)
      return null
    }
    
    const transcription = await transcribeAudio(combinedBuffer, metadata.format, metadata.sampleRate)
    
    if (transcription) {
      console.log('✅ Whisper transcription:', transcription)
      
      // Emit to specific client socket (not broadcast to all)
      const io = getSocketIO()
      if (io) {
        io.to(socketId).emit('transcription-partial', {
          text: transcription,
          isPartial: true,
          timestamp: new Date().toISOString(),
        })
      }
    }

    return transcription
  } catch (error: any) {
    console.error('Error in processAccumulatedAudio:', error)
    return null
  }
}

