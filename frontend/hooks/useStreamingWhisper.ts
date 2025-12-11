'use client'

/**
 * useStreamingWhisper Hook
 * 
 * Manages real-time audio streaming and transcription using Whisper.
 * Captures raw PCM audio from the browser's microphone and streams it
 * to the backend via WebSocket for real-time transcription.
 * 
 * Features:
 * - Direct PCM audio capture using Web Audio API
 * - Real-time streaming to backend via WebSocket
 * - Receives partial and final transcriptions
 */

import { useState, useRef, useCallback, useEffect } from 'react'
import { useWebSocket } from './useWebSocket'

interface UseStreamingWhisperReturn {
  isRecording: boolean
  isProcessing: boolean
  transcript: string
  error: string | null
  startRecording: () => Promise<boolean>
  stopRecording: () => void
}

export function useStreamingWhisper(): UseStreamingWhisperReturn {
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { socket, isConnected } = useWebSocket()
  const mediaRecorderRef = useRef<ScriptProcessorNode | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)

  const startRecording = useCallback(async (): Promise<boolean> => {
    try {
      setError(null)
      setTranscript('')

      // Request microphone access
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        }
      })
      
      streamRef.current = stream

      // Use Web Audio API to capture raw PCM directly (16kHz mono for Whisper)
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000 // Whisper expects 16kHz sample rate
      })
      audioContextRef.current = audioContext
      
      const source = audioContext.createMediaStreamSource(stream)
      // ScriptProcessorNode processes audio in chunks (4096 samples, 1 input channel, 1 output channel)
      const processor = audioContext.createScriptProcessor(4096, 1, 1)
      
      // Process audio chunks in real-time
      processor.onaudioprocess = (e) => {
        if (!socket || !isConnected) {
          console.warn('⚠️ Cannot send audio: socket not connected')
          return
        }
        
        try {
          // Get raw PCM data (Float32Array) from the audio buffer
          const inputData = e.inputBuffer.getChannelData(0)
          
          // Convert Float32Array to base64 for WebSocket transmission
          const uint8Array = new Uint8Array(inputData.buffer)
          const binaryString = Array.from(uint8Array, byte => String.fromCharCode(byte)).join('')
          const base64PCM = btoa(binaryString)
          
          // Send raw PCM audio chunk to backend via WebSocket
          socket.emit('audio-chunk', {
            audio: base64PCM,
            format: 'pcm',
            sampleRate: audioContext.sampleRate,
            timestamp: Date.now(),
          })
        } catch (err) {
          console.error('Error processing audio chunk:', err)
        }
      }
      
      source.connect(processor)
      processor.connect(audioContext.destination)
      
      // Store references for cleanup
      streamRef.current = stream
      mediaRecorderRef.current = processor

      // Processor is already connected and will start processing automatically
      setIsRecording(true)
      setIsProcessing(true) // Processing starts immediately
      
      return true
    } catch (err: any) {
      console.error('Error starting recording:', err)
      let errorMessage = 'Failed to start recording'
      
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errorMessage = 'Microphone permission denied. Please allow microphone access.'
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errorMessage = 'No microphone found. Please connect a microphone.'
      } else {
        errorMessage = err.message || errorMessage
      }

      setError(errorMessage)
      setIsRecording(false)
      return false
    }
  }, [socket, isConnected])

  const stopRecording = useCallback(() => {
    // Disconnect audio processor
    if (mediaRecorderRef.current && isRecording) {
      const processor = mediaRecorderRef.current
      processor.disconnect()
      mediaRecorderRef.current = null
    }
    
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track: MediaStreamTrack) => track.stop())
      streamRef.current = null
    }

    // Send end signal to backend
    if (socket && isConnected) {
      socket.emit('audio-end', { timestamp: Date.now() })
    }

    setIsRecording(false)
    
    // Keep processing state for a moment to show final processing
    setTimeout(() => {
      setIsProcessing(false)
    }, 1000)
  }, [isRecording, socket, isConnected])

  // Listen for real-time transcriptions from backend
  const handleTranscription = useCallback((data: { text: string; isPartial?: boolean }) => {
    if (data.text) {
      setTranscript(data.text)
      setIsProcessing(!data.isPartial) // Still processing if partial
    }
  }, [])

  // Set up WebSocket listeners
  useEffect(() => {
    if (!socket) return

    socket.on('transcription-partial', handleTranscription)
    socket.on('transcription-final', handleTranscription)

    return () => {
      socket.off('transcription-partial', handleTranscription)
      socket.off('transcription-final', handleTranscription)
    }
  }, [socket, handleTranscription])

  return {
    isRecording,
    isProcessing,
    transcript,
    error,
    startRecording,
    stopRecording,
  }
}

