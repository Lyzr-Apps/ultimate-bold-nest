'use client'

import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { Send, MessageCircle } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'

interface Message {
  id: string
  type: 'user' | 'bot'
  content: string
  timestamp: Date
  confidence?: number
  metadata?: {
    sources_used?: string[]
    processing_time?: string
    conversation_context?: string
  }
}

export default function ResumeChatbot() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Focus input on load
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      type: 'user',
      content: input,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      // Build conversation context from previous messages
      const conversationContext = messages
        .slice(-4) // Last 4 messages for context
        .map(msg => `${msg.type === 'user' ? 'User' : 'Bot'}: ${msg.content}`)
        .join('\n')

      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: '68fd6e0671c6b27d6c8eb91d',
          conversation_context: conversationContext
        })
      })

      const data = await response.json()

      // Extract response - handle various response formats
      let botResponse = 'Unable to process your question. Please try again.'
      let confidence = 0
      let metadata = {}

      if (data.success && data.response) {
        const result = data.response

        // Handle JSON response from agent
        if (typeof result === 'object') {
          botResponse = result.result || result.answer || 'No response from agent'
          confidence = result.confidence ?? 0
          metadata = result.metadata || {}
        } else if (typeof result === 'string') {
          // Try to parse as JSON string
          try {
            const parsed = JSON.parse(result)
            botResponse = parsed.result || parsed.answer || result
            confidence = parsed.confidence ?? 0
            metadata = parsed.metadata || {}
          } catch {
            botResponse = result
            confidence = 0.5
          }
        }
      } else if (data.response) {
        // Fallback to raw response
        botResponse = typeof data.response === 'string'
          ? data.response
          : JSON.stringify(data.response)
      }

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: botResponse,
        timestamp: new Date(),
        confidence,
        metadata
      }

      setMessages(prev => [...prev, botMessage])
    } catch (error) {
      console.error('Error calling agent:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        content: 'Sorry, I encountered an error processing your question. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <MessageCircle className="text-blue-600" size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Resume Chat</h1>
              <p className="text-sm text-gray-500">Ask questions about the resume</p>
            </div>
          </div>
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 overflow-hidden flex flex-col max-w-4xl w-full mx-auto">
        <ScrollArea className="flex-1 w-full">
          <div className="p-4 sm:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-64 text-center">
                <div className="space-y-3">
                  <div className="p-4 bg-blue-50 rounded-full w-16 h-16 flex items-center justify-center mx-auto">
                    <MessageCircle className="text-blue-600" size={32} />
                  </div>
                  <h2 className="text-lg font-semibold text-gray-900">Start a Conversation</h2>
                  <p className="text-gray-500 max-w-xs">Ask me anything about the resume. I'll provide accurate answers with citations.</p>
                </div>
              </div>
            ) : (
              <>
                {messages.map((message, index) => (
                  <div
                    key={message.id}
                    className={`flex ${
                      message.type === 'user' ? 'justify-start' : 'justify-end'
                    }`}
                  >
                    <div
                      className={`max-w-xs sm:max-w-md lg:max-w-lg px-4 py-3 rounded-lg shadow-sm ${
                        message.type === 'user'
                          ? 'bg-white text-gray-900 border border-slate-200'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      <p className="text-sm sm:text-base leading-relaxed whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                      {message.type === 'bot' && message.metadata && (
                        <div className="mt-2 pt-2 border-t border-blue-400 text-xs opacity-90">
                          {message.metadata.sources_used && (
                            <p>
                              <span className="font-semibold">Sources:</span> {message.metadata.sources_used.join(', ')}
                            </p>
                          )}
                          {message.confidence !== undefined && (
                            <p>
                              <span className="font-semibold">Confidence:</span> {(message.confidence * 100).toFixed(0)}%
                            </p>
                          )}
                          {message.metadata.processing_time && (
                            <p>
                              <span className="font-semibold">Time:</span> {message.metadata.processing_time}
                            </p>
                          )}
                        </div>
                      )}
                      <time className={`text-xs mt-1 block ${message.type === 'user' ? 'text-gray-400' : 'text-blue-200'}`}>
                        {message.timestamp.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </time>
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white px-4 py-3 rounded-lg shadow-sm flex items-center gap-2">
                      <Spinner className="w-4 h-4" />
                      <span className="text-sm">Analyzing resume...</span>
                    </div>
                  </div>
                )}
                <div ref={scrollRef} />
              </>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Input Area */}
      <div className="bg-white border-t border-slate-200 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <form onSubmit={sendMessage} className="space-y-3">
            <div className="flex gap-2">
              <Input
                ref={inputRef}
                type="text"
                placeholder="Ask about skills, experience, education..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
                className="flex-1 text-sm sm:text-base"
              />
              <Button
                type="submit"
                disabled={loading || !input.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-6"
              >
                <Send size={18} />
                <span className="hidden sm:inline ml-2">Send</span>
              </Button>
            </div>
            <p className="text-xs text-gray-500 text-center">
              Powered by Resume Chatbot
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
