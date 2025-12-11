'use client'

import { useEffect, useState, useCallback } from 'react'
import { io, Socket } from 'socket.io-client'

interface WebSocketState {
  socket: Socket | null
  isConnected: boolean
}

export function useWebSocket() {
  const [state, setState] = useState<WebSocketState>({
    socket: null,
    isConnected: false,
  })

  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3001'
    console.log('Connecting to WebSocket at:', wsUrl)
    const socket = io(wsUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
      timeout: 20000,
    })

    socket.on('connect', () => {
      console.log('✅ Connected to WebSocket server')
      setState((prev) => ({ ...prev, isConnected: true, socket }))
    })

    socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from WebSocket server:', reason)
      setState((prev) => ({ ...prev, isConnected: false }))
    })

    socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error.message)
      setState((prev) => ({ ...prev, isConnected: false }))
    })

    socket.on('connected', (data) => {
      console.log('✅ WebSocket server confirmed connection:', data)
      setState((prev) => ({ ...prev, isConnected: true }))
    })

    socket.on('content-update', (data: { type: string; command: string; payload: any }) => {
      window.dispatchEvent(
        new CustomEvent('voiceCommand', {
          detail: data,
        })
      )
    })

    return () => {
      socket.close()
    }
  }, [])

  return {
    ...state,
  }
}

