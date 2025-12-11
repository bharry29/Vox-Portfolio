import { Server as SocketIOServer } from 'socket.io'
import { processAudioChunk, finalizeTranscription } from '../services/streamingWhisperService'

let ioInstance: SocketIOServer | null = null

export function setupWebSocket(io: SocketIOServer) {
  ioInstance = io

  io.on('connection', (socket) => {
    console.log(`Client connected: ${socket.id}`)

    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`)
    })

    // Real-time audio streaming for Whisper
    socket.on('audio-chunk', async (data: { audio: string; format: string; sampleRate?: number; timestamp: number }) => {
      try {
        await processAudioChunk(socket.id, data.audio, data.format, data.sampleRate)
      } catch (error: any) {
        console.error('Error processing audio chunk:', error)
        socket.emit('transcription-error', {
          error: error.message || 'Failed to process audio chunk',
        })
      }
    })

    socket.on('audio-end', async () => {
      try {
        const finalTranscription = await finalizeTranscription(socket.id)
        
        if (finalTranscription) {
          socket.emit('transcription-final', {
            text: finalTranscription,
            isPartial: false,
            timestamp: new Date().toISOString(),
          })
        }
      } catch (error: any) {
        console.error('Error finalizing transcription:', error)
        socket.emit('transcription-error', {
          error: error.message || 'Failed to finalize transcription',
        })
      }
    })

    // Send welcome message
    socket.emit('connected', {
      message: 'Connected to portfolio WebSocket server',
      timestamp: new Date().toISOString(),
    })
  })

  console.log('WebSocket server initialized')
}

export function getSocketIO(): SocketIOServer | null {
  return ioInstance
}

