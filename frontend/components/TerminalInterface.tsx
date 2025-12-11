'use client'

/**
 * TerminalInterface Component
 * 
 * Main terminal-style UI component for the portfolio website.
 * Supports both text and voice input, with real-time transcription using Whisper.
 * Features:
 * - Terminal-style command interface (black background, green text)
 * - Command history and tab completion
 * - Real-time voice transcription via WebSocket
 * - Dynamic content display based on commands
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useVoiceCommands } from '@/hooks/useVoiceCommands'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useStreamingWhisper } from '@/hooks/useStreamingWhisper'
import About from './About'
import Projects from './Projects'
import Skills from './Skills'
import Contact from './Contact'

interface Message {
  type: 'user' | 'system' | 'response' | 'error'
  content: string
  timestamp: Date
}

interface ConversationState {
  isActive: boolean
  currentContent: string | null
}

// Timeout for hiding content after inactivity (5 minutes)
const CONVERSATION_TIMEOUT = 300000

export default function TerminalInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      type: 'system',
      content: 'Welcome to Bharath\'s Portfolio Terminal',
      timestamp: new Date(),
    },
    {
      type: 'system',
      content: 'Type "help" for available commands or use voice input.',
      timestamp: new Date(),
    },
  ])
  const [inputText, setInputText] = useState('')
  const [conversation, setConversation] = useState<ConversationState>({
    isActive: false,
    currentContent: null,
  })
  const [inputMode, setInputMode] = useState<'text' | 'audio'>('text')
  const [commandHistory, setCommandHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const processingRef = useRef<Set<string>>(new Set())
  
  const { executeCommand } = useVoiceCommands()
  const { isConnected } = useWebSocket()
  const { 
    isRecording: isAudioRecording, 
    isProcessing, 
    transcript: streamingTranscript,
    error: recorderError, 
    startRecording, 
    stopRecording 
  } = useStreamingWhisper()

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Update transcript from streaming
  useEffect(() => {
    if (streamingTranscript && inputMode === 'audio') {
      setInputText(streamingTranscript)
    }
  }, [streamingTranscript, inputMode])

  /**
   * Add a message to the terminal output
   * Prevents duplicate short messages while allowing long formatted messages (like help)
   */
  const addMessage = useCallback((type: 'user' | 'system' | 'response' | 'error', content: string) => {
    setMessages(prev => {
      // Prevent duplicate messages by checking the last few messages
      // But allow help command and other long multi-line messages
      const recentMessages = prev.slice(-3)
      const isDuplicate = recentMessages.some(
        msg => msg.type === type && msg.content === content && content.length < 50
      )
      if (isDuplicate) {
        return prev
      }
      return [...prev, {
        type,
        content,
        timestamp: new Date(),
      }]
    })
  }, [])

  /**
   * Process a command entered by the user
   * Handles both built-in terminal commands and portfolio-specific commands
   */
  const processCommand = useCallback((commandText: string) => {
    if (!commandText.trim()) return
    
    // Prevent duplicate processing
    const trimmedCommand = commandText.trim()
    
    // Check if we're already processing this exact command
    if (processingRef.current.has(trimmedCommand)) {
      return
    }
    
    processingRef.current.add(trimmedCommand)
    
    // Clear the processing flag after a short delay
    setTimeout(() => {
      processingRef.current.delete(trimmedCommand)
    }, 1000)
    
    const lowerCommand = trimmedCommand.toLowerCase()

    // Handle built-in terminal commands (clear, help, whoami, ls, exit)
    if (lowerCommand === 'clear' || lowerCommand === 'cls') {
      setMessages([
        {
          type: 'system',
          content: 'Terminal cleared. Type "help" for available commands.',
          timestamp: new Date(),
        },
      ])
      setConversation({ isActive: false, currentContent: null })
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      return
    }

    if (lowerCommand === 'help' || lowerCommand === '--help' || lowerCommand === '-h') {
      addMessage('user', trimmedCommand)
      addMessage('response', `Available Commands:

help
  Show this help message

clear, cls
  Clear the terminal screen

whoami
  Show portfolio owner information

ls, list, dir
  List all available portfolio sections

about
  Show about me and background information

projects
  Display all portfolio projects

skills
  Show technical skills and expertise

contact
  Display contact information and links

exit, quit
  Close terminal and reload page

Examples:
  $ about      → Show about information
  $ projects   → List all projects
  $ skills     → Display technical skills
  $ contact    → Show contact details`)
      return
    }

    if (lowerCommand === 'whoami') {
      addMessage('user', trimmedCommand)
      addMessage('response', 'Bharath Vadlamannati - Software Development Engineer')
      return
    }

    if (lowerCommand === 'ls' || lowerCommand === 'list' || lowerCommand === 'dir') {
      addMessage('user', trimmedCommand)
      addMessage('response', `Available sections:

  about     - About me and background
  projects  - Portfolio projects
  skills    - Technical skills
  contact   - Contact information`)
      return
    }

    if (lowerCommand === 'exit' || lowerCommand === 'quit') {
      addMessage('user', trimmedCommand)
      addMessage('response', 'Closing terminal...')
      setTimeout(() => {
        window.location.reload()
      }, 1000)
      return
    }

    // Add user message
    addMessage('user', trimmedCommand)

    // Process portfolio commands (without triggering WebSocket event loop)
    const result = executeCommand(trimmedCommand)
    
    if (result) {
      setConversation({
        isActive: true,
        currentContent: result.type,
      })

      // Add response message
      let responseText = ''
      switch (result.type) {
        case 'show-about':
          responseText = 'Displaying about information...'
          break
        case 'filter-projects':
          responseText = result.payload?.technology 
            ? `Filtering projects by technology: ${result.payload.technology}...`
            : 'Displaying all projects...'
          break
        case 'show-skills':
          responseText = result.payload?.category
            ? `Displaying ${result.payload.category} skills...`
            : 'Displaying all skills...'
          break
        case 'show-contact':
          responseText = 'Displaying contact information...'
          break
        default:
          responseText = 'Command executed.'
      }
      
      addMessage('response', responseText)

      // Reset timeout - content stays visible until next command or explicit clear
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      // Only hide content after a very long timeout (5 minutes) or when user runs clear command
      timeoutRef.current = setTimeout(() => {
        setConversation({
          isActive: false,
          currentContent: null,
        })
        // Don't show timeout message - just silently hide content
      }, CONVERSATION_TIMEOUT)
    } else {
      // Show terminal-style error for unrecognized commands
      addMessage('response', `bash: ${trimmedCommand}: command not found`)
      addMessage('system', `Type "help" to see all available commands.`)
    }
  }, [executeCommand, addMessage])

  const handleTextSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const command = inputText.trim()
    if (command && !processingRef.current.has(command)) {
      setCommandHistory(prev => [...prev, command].slice(-50))
      setHistoryIndex(-1)
      setInputText('')
      processCommand(command)
    }
  }, [inputText, processCommand])

  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      e.stopPropagation()
      const command = inputText.trim()
      if (command && !processingRef.current.has(command)) {
        // Add to history
        setCommandHistory(prev => [...prev, command].slice(-50)) // Keep last 50 commands
        setHistoryIndex(-1)
        setInputText('')
        processCommand(command)
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 
          ? commandHistory.length - 1 
          : Math.max(0, historyIndex - 1)
        setHistoryIndex(newIndex)
        setInputText(commandHistory[newIndex])
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1)
          setInputText('')
        } else {
          setHistoryIndex(newIndex)
          setInputText(commandHistory[newIndex])
        }
      }
    } else if (e.key === 'Tab') {
      e.preventDefault()
      // Tab completion
      const commands = ['help', 'clear', 'cls', 'whoami', 'ls', 'list', 'dir', 'about', 'projects', 'skills', 'contact', 'exit', 'quit']
      const current = inputText.trim().toLowerCase()
      const matches = commands.filter(cmd => cmd.startsWith(current))
      if (matches.length === 1) {
        setInputText(matches[0] + ' ')
      } else if (matches.length > 1) {
        // Show possible completions
        addMessage('response', `Possible completions: ${matches.join(', ')}`)
      }
    }
  }, [inputText, processCommand, commandHistory, historyIndex, addMessage])

  const handleAudioToggle = useCallback(async () => {
    if (isAudioRecording) {
      stopRecording()
      // Process the final transcript
      if (streamingTranscript) {
        processCommand(streamingTranscript)
      }
    } else {
      setInputMode('audio')
      setInputText('')
      await startRecording()
    }
  }, [isAudioRecording, startRecording, stopRecording, streamingTranscript, processCommand])

  const handleTextMode = useCallback(() => {
    if (isAudioRecording) {
      stopRecording()
    }
    setInputMode('text')
    inputRef.current?.focus()
  }, [isAudioRecording, stopRecording])

  // Listen for WebSocket commands (only from external sources, not from executeCommand)
  useEffect(() => {
    const handleWebSocketCommand = (event: CustomEvent) => {
      // Only process if it's from an external source (has a type but not from our executeCommand)
      if (event.detail && event.detail.command && !event.detail._internal) {
        const command = event.detail.command
        if (command) {
          processCommand(command)
        }
      }
    }

    window.addEventListener('voiceCommand', handleWebSocketCommand as EventListener)
    return () => window.removeEventListener('voiceCommand', handleWebSocketCommand as EventListener)
  }, [processCommand])

  return (
    <div className="min-h-screen bg-black text-green-400 font-mono overflow-hidden">
      {/* Terminal Header */}
      <div className="border-b border-green-500/30 px-4 py-2 flex items-center justify-between bg-black/80">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className="ml-3 text-green-400 text-xs font-mono">portfolio-terminal</span>
        </div>
        <div className="flex items-center gap-3">
          <div className={`text-xs font-mono ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
            {isConnected ? '●' : '○'} {isConnected ? 'CONNECTED' : 'DISCONNECTED'}
          </div>
        </div>
      </div>

      {/* Terminal Content */}
      <div className="h-[calc(100vh-180px)] overflow-y-auto p-4 bg-black">
        <div className="space-y-0.5">
          {messages.map((msg, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-start gap-2 text-sm leading-relaxed"
            >
              <span className="text-green-500 shrink-0 font-mono select-none">
                {msg.type === 'user' ? '$' : msg.type === 'system' ? '>' : msg.type === 'error' ? '!' : '→'}
              </span>
              <span className={`font-mono whitespace-pre-wrap break-words ${
                msg.type === 'user' ? 'text-green-300' :
                msg.type === 'system' ? 'text-green-500/80' :
                msg.type === 'error' ? 'text-red-400' :
                'text-green-400'
              }`}>
                {msg.content}
              </span>
            </motion.div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Content Display Area */}
        <AnimatePresence>
          {conversation.currentContent && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 border-t border-green-500/20 pt-4"
            >
              {conversation.currentContent === 'show-about' && <About />}
              {conversation.currentContent === 'filter-projects' && <Projects />}
              {conversation.currentContent === 'show-skills' && <Skills />}
              {conversation.currentContent === 'show-contact' && <Contact />}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Terminal Input Area */}
      <div className="border-t border-green-500/30 p-3 bg-black/80">
        <div className="flex items-center gap-3">
          {/* Input Mode Toggle */}
          <div className="flex gap-1.5">
            <button
              onClick={handleTextMode}
              className={`px-2.5 py-1 text-xs border font-mono transition-colors ${
                inputMode === 'text' 
                  ? 'border-green-400 bg-green-400/10 text-green-400' 
                  : 'border-green-500/30 text-green-500/50 hover:border-green-400/50 hover:text-green-400'
              }`}
            >
              TEXT
            </button>
            <button
              onClick={handleAudioToggle}
              className={`px-2.5 py-1 text-xs border font-mono transition-colors ${
                inputMode === 'audio' 
                  ? 'border-green-400 bg-green-400/10 text-green-400' 
                  : 'border-green-500/30 text-green-500/50 hover:border-green-400/50 hover:text-green-400'
              }`}
            >
              {isAudioRecording ? '● REC' : 'MIC'}
            </button>
          </div>

          {/* Input Field */}
          <form onSubmit={handleTextSubmit} className="flex-1 flex items-center gap-2">
            <span className="text-green-400 font-mono select-none">$</span>
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={inputText}
                onChange={(e) => {
                  setInputText(e.target.value)
                  setHistoryIndex(-1)
                }}
                onKeyDown={handleKeyPress}
                disabled={inputMode === 'audio' && isAudioRecording}
                placeholder={inputMode === 'audio' && isAudioRecording ? 'Listening...' : ''}
                className="w-full bg-transparent text-green-400 outline-none font-mono text-sm caret-green-400"
                autoFocus
              />
              {!inputText && !(inputMode === 'audio' && isAudioRecording) && (
                <span className="absolute left-0 text-green-500/50 font-mono text-sm pointer-events-none">
                  Type a command or press Tab for completion...
                </span>
              )}
            </div>
            {inputMode === 'audio' && isAudioRecording && (
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ repeat: Infinity, duration: 1 }}
                className="text-red-400 text-xs"
              >
                ●
              </motion.span>
            )}
          </form>
        </div>

        {/* Status Bar */}
        {(isProcessing || recorderError || (streamingTranscript && inputMode === 'audio')) && (
          <div className="mt-2 text-xs text-green-500/50 flex items-center gap-4 font-mono">
            {isProcessing && (
              <span className="text-green-400 flex items-center gap-1">
                <motion.span
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                >
                  ⟳
                </motion.span>
                Processing...
              </span>
            )}
            {recorderError && <span className="text-red-400">Error: {recorderError}</span>}
            {streamingTranscript && inputMode === 'audio' && (
              <span className="text-green-400">Heard: {streamingTranscript}</span>
            )}
          </div>
        )}
        {/* Command hints */}
        {inputMode === 'text' && inputText.length === 0 && (
          <div className="mt-2 text-xs text-green-500/50 font-mono">
            Tip: Use ↑/↓ for command history, Tab for completion
          </div>
        )}
      </div>

    </div>
  )
}

