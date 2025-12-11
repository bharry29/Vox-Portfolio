/**
 * Whisper Service
 * 
 * Handles initialization and transcription using the Whisper model.
 * Uses @xenova/transformers for on-device speech recognition.
 * 
 * Note: Uses Function constructor for dynamic import to avoid
 * TypeScript's CommonJS transformation (prevents ERR_REQUIRE_ESM errors).
 */

import { getSocketIO } from '../websocket/socketHandler'

let transcriber: any = null
let isInitializing = false

/**
 * Initialize the Whisper model (lazy loading)
 * Uses dynamic import with Function constructor to ensure ES module compatibility
 */
async function initializeWhisper() {
  if (transcriber) {
    return transcriber
  }

  if (isInitializing) {
    // Wait for initialization to complete
    while (isInitializing) {
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    return transcriber
  }

  isInitializing = true
  try {
    console.log('Initializing Whisper model...')
    // Use Function constructor to ensure dynamic import is not transformed by TypeScript
    const importTransformers = new Function('specifier', 'return import(specifier)')
    const transformersModule = await importTransformers('@xenova/transformers')
    const { pipeline } = transformersModule
    transcriber = await pipeline(
      'automatic-speech-recognition',
      'Xenova/whisper-tiny.en' // Using tiny model for faster processing
    )
    console.log('✅ Whisper model loaded successfully')
    isInitializing = false
    return transcriber
  } catch (error) {
    console.error('Error initializing Whisper:', error)
    isInitializing = false
    throw error
  }
}

/**
 * Transcribe audio buffer using Whisper
 * 
 * @param audioBuffer - Audio data as Buffer (will be converted to Float32Array)
 * @param format - Audio format (must be 'pcm')
 * @param sampleRate - Sample rate in Hz (must be provided for PCM)
 * @returns Transcribed text string
 */
export async function transcribeAudio(audioBuffer: Buffer, format: string, sampleRate?: number): Promise<string> {
  try {
    const transcriber = await initializeWhisper()
    
    console.log('Transcribing audio with Whisper...', {
      bufferSize: audioBuffer.length,
      format,
      sampleRate,
    })

    if (format !== 'pcm' || !sampleRate) {
      throw new Error(`Unsupported audio format: ${format}. Only PCM format is supported.`)
    }

    // Convert Buffer to Float32Array (Whisper expects Float32Array input)
    const float32Array = new Float32Array(audioBuffer.buffer, audioBuffer.byteOffset, audioBuffer.byteLength / 4)
    console.log(`✅ Processing PCM audio: ${float32Array.length} samples at ${sampleRate}Hz`)
    
    // Check if audio has actual content (not just silence)
    const maxAmplitude = Math.max(...Array.from(float32Array).map(Math.abs))
    console.log(`📊 Audio amplitude: ${maxAmplitude.toFixed(4)} (should be > 0.01 for speech)`)
    
    if (maxAmplitude < 0.01) {
      console.log('⚠️ Audio appears to be silence or too quiet')
      return ''
    }
    
    // Run Whisper transcription
    const result = await transcriber(float32Array, {
      language: 'en',
      task: 'transcribe',
      return_timestamps: false,
    })

    const transcription = result?.text?.trim() || ''
    console.log('✅ Whisper transcription:', transcription || '(empty - no speech detected)')

    return transcription
  } catch (error: any) {
    console.error('❌ Whisper transcription error:', error)
    throw new Error(`Transcription failed: ${error.message || 'Unknown error'}`)
  }
}

