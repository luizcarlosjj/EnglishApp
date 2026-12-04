'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useChatStore, useChatHydrated } from '@/hooks/useChat'
import { useVoice } from '@/hooks/useVoice'
import { ChatHeader } from '@/components/chat/ChatHeader'
import { EngagementBar } from '@/components/chat/EngagementBar'
import { MessageBubble } from '@/components/chat/MessageBubble'
import { TypingIndicator } from '@/components/chat/TypingIndicator'
import { ChatInputArea } from '@/components/chat/ChatInputArea'
import { HelpModal } from '@/components/chat/HelpModal'
import { EndedBanner } from '@/components/chat/EndedBanner'
import { BriefBanner } from '@/components/chat/BriefBanner'
import { LiveCallOverlay } from '@/components/chat/LiveCallOverlay'
import { useLiveCall } from '@/hooks/useLiveCall'
import { formatChatDate } from '@/lib/utils'
import { getSoundEnabled, playBlip } from '@/lib/preferences'

export default function ChatPage() {
  const router = useRouter()
  const { user, loading: authLoading, token } = useAuth()
  const hydrated = useChatHydrated()
  const {
    scenario, messages, engagement, engagementVisible, isTyping, ended,
    setEngagementVisible, inputValue, setInputValue,
    addUserMessage, addPersonaMessage, processPersonaReply, sendPersonaOpening, endConversation, incrementHelp, startScenario,
  } = useChatStore()

  const { isListening, ttsEnabled, startListening, stopListening, speak, speakNow, stopSpeaking, toggleTTS, supported: voiceSupported } = useVoice()

  const call = useLiveCall({ onUserText: addUserMessage, onPersonaText: addPersonaMessage })
  const [callOpen, setCallOpen] = useState(false)

  const [showHelp, setShowHelp] = useState(false)
  const [sendError, setSendError] = useState('')
  const initialized = useRef(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const spokenCountRef = useRef(0)
  const blipCountRef = useRef(0)
  const countsSynced = useRef(false)
  const soundEnabledRef = useRef(false)

  const assistantCount = messages.filter(m => m.role === 'assistant').length

  useEffect(() => {
    soundEnabledRef.current = getSoundEnabled()
  }, [])

  useEffect(() => {
    if (!authLoading && !user) router.replace('/login')
  }, [authLoading, user, router])

  useEffect(() => {
    if (!hydrated || authLoading || !user) return
    if (!scenario) { router.replace('/scenarios'); return }
    // Messages restored from sessionStorage must not be re-spoken / re-blipped
    if (!countsSynced.current) {
      countsSynced.current = true
      const n = useChatStore.getState().messages.filter(m => m.role === 'assistant').length
      spokenCountRef.current = n
      blipCountRef.current = n
    }
    if (!token || initialized.current) return
    initialized.current = true
    // Only send the opening for a fresh conversation (not after a refresh)
    if (scenario.who_starts === 'persona' && useChatStore.getState().messages.length === 0) {
      sendPersonaOpening(token)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, authLoading, user, scenario, token])

  useEffect(() => {
    if (!countsSynced.current) return
    if (assistantCount > blipCountRef.current && soundEnabledRef.current && !callOpen) playBlip()
    blipCountRef.current = assistantCount
  }, [assistantCount])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // Call ended by itself (time limit, network) → close the overlay
  useEffect(() => {
    if (callOpen && call.status === 'idle') setCallOpen(false)
  }, [callOpen, call.status])

  useEffect(() => {
    if (!ttsEnabled) return
    const personaMsgs = messages.filter(m => m.role === 'assistant')
    // Lines from a voice call were already heard — don't read them again
    if (callOpen) { spokenCountRef.current = personaMsgs.length; return }
    if (personaMsgs.length > spokenCountRef.current) {
      spokenCountRef.current = personaMsgs.length
      speak(personaMsgs[personaMsgs.length - 1].content)
    }
  }, [messages, ttsEnabled, speak, callOpen])

  useEffect(() => {
    if (!ttsEnabled) stopSpeaking()
  }, [ttsEnabled, stopSpeaking])

  async function handleSend() {
    const text = inputValue.trim()
    if (!text || ended || !token) return
    setInputValue('')
    setSendError('')
    addUserMessage(text)
    try {
      await processPersonaReply(token)
    } catch (e: unknown) {
      const msg = (e as Error).message
      setSendError(msg.startsWith('Limite') ? `⚠️ ${msg}` : '⚠️ Erro de conexão. Verifique sua internet e tente novamente.')
    }
  }

  function handleRestart() {
    if (!scenario || !token) return
    if (!confirm('Reiniciar conversa? Todo o progresso será perdido.')) return
    startScenario(scenario)
    spokenCountRef.current = 0
    blipCountRef.current = 0
    stopSpeaking()
    if (scenario.who_starts === 'persona') {
      sendPersonaOpening(token)
    }
  }

  function handleCall() {
    if (!scenario || !token) return
    stopSpeaking()
    if (isListening) stopListening()
    setCallOpen(true)
    call.start(scenario.code, useChatStore.getState().messages, token)
  }

  function handleHangUp() {
    call.hangUp()
    setCallOpen(false)
  }

  function handleMicToggle() {
    if (isListening) {
      stopListening()
    } else {
      startListening((text) => {
        const current = useChatStore.getState().inputValue
        setInputValue(current ? current + ' ' + text : text)
      })
    }
  }

  function handleBack() {
    if (messages.length > 0 && !ended) {
      if (!confirm('Sair desta conversa? Seu progresso será perdido.')) return
    }
    router.push(scenario?.category === 'free' ? '/practice' : '/scenarios')
  }

  if (!hydrated || !scenario || !user) return null

  return (
    <div className="relative flex flex-col h-full">
      <ChatHeader
        scenario={scenario}
        isTyping={isTyping}
        ended={ended}
        onBack={handleBack}
        onToggleEngagement={() => setEngagementVisible(!engagementVisible)}
        onFinish={() => { endConversation(); router.push('/evaluation') }}
        ttsEnabled={ttsEnabled}
        onToggleTTS={voiceSupported ? toggleTTS : undefined}
        onRestart={handleRestart}
        onCall={handleCall}
      />
      {engagementVisible && <EngagementBar value={engagement} />}
      <div className="flex-1 overflow-y-auto bg-wa-bg px-2.5 py-3 flex flex-col">
        <div className="text-center my-2">
          <span className="bg-wa-dark3/80 text-wa-sub text-xs px-2.5 py-1 rounded-lg">{formatChatDate()}</span>
        </div>
        <BriefBanner scenario={scenario} />
        {messages.map((msg, i) => (
          <MessageBubble
            key={i}
            message={msg}
            onSpeak={voiceSupported && msg.role === 'assistant' ? speakNow : undefined}
          />
        ))}
        {isTyping && <TypingIndicator />}
        {sendError && (
          <div className="text-center my-1">
            <span className="bg-red-900/30 text-red-300 text-xs px-3 py-1 rounded-lg">{sendError}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      {ended ? (
        <EndedBanner onEvaluate={() => router.push('/evaluation')} />
      ) : (
        <ChatInputArea
          value={inputValue}
          onChange={setInputValue}
          onSend={handleSend}
          onHelp={() => setShowHelp(true)}
          disabled={isTyping}
          showMic={voiceSupported}
          isListening={isListening}
          onMicToggle={handleMicToggle}
        />
      )}
      {callOpen && (
        <LiveCallOverlay
          scenario={scenario}
          status={call.status}
          error={call.error}
          elapsed={call.elapsed}
          muted={call.muted}
          caption={call.caption}
          onToggleMute={call.toggleMute}
          onHangUp={handleHangUp}
        />
      )}
      {showHelp && token && (
        <HelpModal
          scenario={scenario}
          token={token}
          onClose={() => setShowHelp(false)}
          onSelect={(text) => { setInputValue(text); setShowHelp(false) }}
          onHelpUsed={incrementHelp}
        />
      )}
    </div>
  )
}
