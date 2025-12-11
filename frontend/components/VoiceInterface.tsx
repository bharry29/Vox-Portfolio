'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useVoiceCommands } from '@/hooks/useVoiceCommands'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useStreamingWhisper } from '@/hooks/useStreamingWhisper'
import About from './About'
import Projects from './Projects'
import Skills from './Skills'
import Contact from './Contact'

interface ConversationState {
  isActive: boolean
  lastActivity: number
  currentContent: string | null
}

const CONVERSATION_TIMEOUT = 10000 // 10 seconds of inactivity

export default function VoiceInterface() {
  const [conversation, setConversation] = useState<ConversationState>({
    isActive: false,
    lastActivity: Date.now(),
    currentContent: null,
  })
  const [showContent, setShowContent] = useState(false)
  const [isPressing, setIsPressing] = useState(false)
  const [transcript, setTranscript] = useState<string>('')
  const [permissionError, setPermissionError] = useState<string | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const { executeCommand } = useVoiceCommands()
  const { isConnected } = useWebSocket()
  const { 
    isRecording, 
    isProcessing, 
    transcript: streamingTranscript,
    error: recorderError, 
    startRecording, 
    stopRecording 
  } = useStreamingWhisper()
  
  // Update transcript from streaming in real-time
  useEffect(() => {
    if (streamingTranscript) {
      setTranscript(streamingTranscript)
    }
  }, [streamingTranscript])

  const endConversation = useCallback(() => {
    setConversation({
      isActive: false,
      lastActivity: Date.now(),
      currentContent: null,
    })
    setShowContent(false)
    setTranscript('')

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
  }, [])

  const handleVoiceCommand = useCallback((commandText: string) => {
    setConversation({
      isActive: true,
      lastActivity: Date.now(),
      currentContent: null,
    })
    setShowContent(true)

    const result = executeCommand(commandText)
    if (result) {
      setConversation((prev) => ({
        ...prev,
        currentContent: result.type,
        lastActivity: Date.now(),
      }))
    }

    // Reset timeout
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = setTimeout(() => {
      endConversation()
    }, CONVERSATION_TIMEOUT)
  }, [executeCommand, endConversation])


  const handlePTTStart = useCallback(async () => {
    console.log('PTT Start triggered')
    setIsPressing(true)
    setPermissionError(null)
    const started = await startRecording()
    if (!started) {
      setIsPressing(false)
    }
  }, [startRecording])

  const handlePTTEnd = useCallback(() => {
    console.log('PTT End triggered')
    setIsPressing(false)
    stopRecording()
    
    // Process final transcript when it arrives
    // The streaming hook will update transcript via WebSocket
    
    // Keep transcript visible for a moment before clearing
    setTimeout(() => {
      if (streamingTranscript) {
        handleVoiceCommand(streamingTranscript)
      }
      setTimeout(() => {
        setTranscript('')
      }, 3000)
    }, 500) // Small delay to get final transcription
    
    // Don't end conversation immediately - wait for timeout
    if (conversation.isActive) {
      // Reset timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      timeoutRef.current = setTimeout(() => {
        endConversation()
      }, CONVERSATION_TIMEOUT)
    }
  }, [stopRecording, conversation.isActive, endConversation, handleVoiceCommand, streamingTranscript])

  // Handle recorder errors
  useEffect(() => {
    if (recorderError) {
      setPermissionError(recorderError)
    }
  }, [recorderError])

  // Listen for WebSocket commands (from Dialogflow)
  useEffect(() => {
    const handleWebSocketCommand = (event: CustomEvent) => {
      const command = event.detail.command
      if (command) {
        handleVoiceCommand(command)
      }
    }

    window.addEventListener('voiceCommand', handleWebSocketCommand as EventListener)
    return () => window.removeEventListener('voiceCommand', handleWebSocketCommand as EventListener)
  }, [handleVoiceCommand])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Futuristic Background */}
      <div className="fixed inset-0 bg-black">
        {/* Animated Grid */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{
            backgroundImage: `
              linear-gradient(rgba(0, 255, 255, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0, 255, 255, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
            animation: 'gridMove 20s linear infinite',
          }} />
        </div>

        {/* Floating Particles */}
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 bg-cyan-400 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.3, 1, 0.3],
              scale: [1, 1.5, 1],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      {/* Voice Interface Overlay */}
      <div className="fixed inset-0 flex items-center justify-center z-50">
        <div className="text-center pointer-events-none">
          {/* Connection Status */}
          <AnimatePresence>
            {!isConnected && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-8"
              >
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass text-red-400 text-sm">
                  <div className="w-2 h-2 bg-red-400 rounded-full animate-pulse" />
                  <span>Connecting...</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Voice Indicator - PTT Button */}
          <motion.button
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handlePTTStart()
            }}
            onMouseUp={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handlePTTEnd()
            }}
            onMouseLeave={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handlePTTEnd()
            }}
            onTouchStart={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handlePTTStart()
            }}
            onTouchEnd={(e) => {
              e.preventDefault()
              e.stopPropagation()
              handlePTTEnd()
            }}
            className="relative outline-none focus:outline-none pointer-events-auto cursor-pointer select-none"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="button"
          >
            <motion.div
              className="relative"
              animate={(isRecording || isProcessing || isPressing) ? { scale: [1, 1.1, 1] } : {}}
              transition={{ repeat: (isRecording || isProcessing || isPressing) ? Infinity : 0, duration: 1.5 }}
            >
              <div className={`w-40 h-40 rounded-full flex items-center justify-center transition-all ${
                isRecording || isProcessing || isPressing
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 shadow-2xl shadow-cyan-500/70' 
                  : 'glass border-2 border-cyan-500/50 hover:border-cyan-400'
              }`}>
                {isRecording || isProcessing || isPressing ? (
                  <motion.div
                    className="relative"
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 0.8 }}
                  >
                    {/* Modern Microphone Icon */}
                    <svg
                      width="64"
                      height="64"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="drop-shadow-lg"
                    >
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                      <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                    {/* Sound waves */}
                    <motion.div
                      className="absolute inset-0 flex items-center justify-center"
                      animate={{ opacity: [0.3, 0.7, 0.3] }}
                      transition={{ repeat: Infinity, duration: 1 }}
                    >
                      <div className="w-20 h-20 rounded-full border-2 border-white/30" />
                    </motion.div>
                  </motion.div>
                ) : (
                  <div className="relative">
                    {/* Modern Microphone Icon - Idle */}
                    <svg
                      width="64"
                      height="64"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-cyan-400"
                    >
                      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                      <line x1="12" y1="19" x2="12" y2="23" />
                      <line x1="8" y1="23" x2="16" y2="23" />
                    </svg>
                  </div>
                )}
              </div>
              
              {(isRecording || isProcessing || isPressing) && (
                <>
                  <motion.div
                    className="absolute inset-0 rounded-full border-4 border-cyan-400"
                    animate={{ scale: [1, 1.5, 1.5], opacity: [1, 0, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  />
                  <motion.div
                    className="absolute inset-0 rounded-full border-4 border-blue-400"
                    animate={{ scale: [1, 2, 2], opacity: [1, 0, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5, delay: 0.3 }}
                  />
                </>
              )}
            </motion.div>
          </motion.button>

          {/* Live Transcript Display - Always visible when listening */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 max-w-3xl mx-auto pointer-events-auto"
          >
            <div className="glass-strong rounded-xl p-6 border border-cyan-500/30">
              <div className="flex items-center gap-2 mb-3">
                <motion.div
                  className="w-2 h-2 bg-cyan-400 rounded-full"
                  animate={(isRecording || isProcessing || isPressing) ? { opacity: [1, 0.3, 1] } : { opacity: 0.3 }}
                  transition={{ repeat: (isRecording || isProcessing || isPressing) ? Infinity : 0, duration: 1 }}
                />
                <div className="text-cyan-400 text-xs font-mono uppercase tracking-wider">
                  {isProcessing ? 'Transcribing with Whisper...' : isRecording || isPressing ? 'Recording & Transcribing...' : 'Ready'}
                </div>
              </div>
              <div className="min-h-[60px] flex items-center">
                {transcript ? (
                  <motion.div
                    key={transcript}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-white font-mono text-lg leading-relaxed w-full"
                  >
                    {transcript}
                    {(isRecording || isProcessing || isPressing) && (
                      <motion.span
                        animate={{ opacity: [1, 0] }}
                        transition={{ repeat: Infinity, duration: 0.8 }}
                        className="inline-block w-1 h-5 bg-cyan-400 ml-1 align-middle"
                      />
                    )}
                  </motion.div>
                ) : (
                  <div className="text-gray-500 font-mono text-base italic w-full">
                    {isProcessing 
                      ? 'Transcribing in real-time...' 
                      : isRecording || isPressing 
                        ? 'Speak now - transcription appears as you speak...' 
                        : 'Press and hold the microphone to start speaking'}
                  </div>
                )}
              </div>
            </div>
          </motion.div>

          {/* PTT Instructions */}
          <motion.div
            className="mt-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-cyan-400/80 text-sm font-mono mb-2">
              {isProcessing 
                ? 'Processing...' 
                : isRecording || isPressing 
                  ? 'Release to process command' 
                  : 'Press & Hold to Speak'}
            </p>
            {permissionError && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-4 px-4 py-3 rounded-lg bg-red-500/20 border border-red-500/50 text-red-400 text-sm max-w-md mx-auto pointer-events-auto"
              >
                <div className="flex items-start gap-2">
                  <span className="text-red-400">⚠️</span>
                  <div>
                    <p className="font-semibold mb-1">Error</p>
                    <p>{permissionError}</p>
                    {permissionError.includes('network') || permissionError.includes('Network') ? (
                      <button
                        onClick={() => {
                          setPermissionError(null)
                          if (isPressing) {
                            handlePTTStart()
                          }
                        }}
                        className="mt-2 px-3 py-1 rounded bg-red-500/30 hover:bg-red-500/40 text-white text-xs transition-colors"
                      >
                        Retry
                      </button>
                    ) : null}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Status Text */}
          {!isPressing && !isRecording && !isProcessing && (
            <motion.div
              className="mt-6 text-cyan-400/60 text-sm font-mono"
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              {conversation.isActive 
                ? 'Press & Hold to continue...' 
                : 'Press & Hold the mic to speak'}
            </motion.div>
          )}
        </div>
      </div>

      {/* Content Area - Only shows when voice commands are active */}
      <AnimatePresence>
        {showContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="relative z-10 pt-32 pb-20"
          >
            <div className="container mx-auto max-w-6xl px-4">
              {conversation.currentContent === 'show-about' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <About />
                </motion.div>
              )}

              {conversation.currentContent === 'filter-projects' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Projects />
                </motion.div>
              )}

              {conversation.currentContent === 'show-skills' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Skills />
                </motion.div>
              )}

              {conversation.currentContent === 'show-contact' && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Contact />
                </motion.div>
              )}

              {!conversation.currentContent && conversation.isActive && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center"
                >
                  <div className="glass rounded-2xl p-12 max-w-2xl mx-auto">
                    <h2 className="text-3xl font-bold gradient-text mb-4">Ready to Respond</h2>
                    <p className="text-gray-400">
                      Ask me about my projects, skills, experience, or contact information.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        @keyframes gridMove {
          0% { transform: translate(0, 0); }
          100% { transform: translate(50px, 50px); }
        }
      `}</style>
    </div>
  )
}

