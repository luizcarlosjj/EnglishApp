import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Scenario, Message, EngagementEntry, Evaluation } from '@/lib/types'
import { typingDelay, sleep, now } from '@/lib/utils'
import { requestPersonaReply } from '@/lib/api'
import { getCorrectionLevel } from '@/lib/preferences'

interface ChatStore {
  scenario: Scenario | null
  messages: Message[]
  engagement: number
  engagementLog: EngagementEntry[]
  helpCount: number
  startTime: number | null
  ended: boolean
  engagementVisible: boolean
  evaluation: Evaluation | null
  sessionSaved: boolean
  isTyping: boolean
  inputValue: string
  _hasHydrated: boolean

  startScenario: (s: Scenario) => void
  addUserMessage: (text: string) => void
  addPersonaMessage: (text: string) => void
  updateEngagement: (flow: 'good' | 'ok' | 'bad') => void
  endConversation: () => void
  setTyping: (v: boolean) => void
  setEngagementVisible: (v: boolean) => void
  setInputValue: (v: string) => void
  incrementHelp: () => void
  setEvaluation: (ev: Evaluation | null) => void
  markSessionSaved: () => void
  setHasHydrated: (v: boolean) => void
  processPersonaReply: (token: string) => Promise<void>
  sendPersonaOpening: (token: string) => Promise<void>
  reset: () => void
}

export const useChatStore = create<ChatStore>()(persist((set, get) => ({
  scenario: null,
  messages: [],
  engagement: 70,
  engagementLog: [],
  helpCount: 0,
  startTime: null,
  ended: false,
  engagementVisible: false,
  evaluation: null,
  sessionSaved: false,
  isTyping: false,
  inputValue: '',
  _hasHydrated: false,

  startScenario: (s) => set({
    scenario: s, messages: [], engagement: 70, engagementLog: [],
    helpCount: 0, startTime: Date.now(), ended: false,
    engagementVisible: false, evaluation: null, sessionSaved: false,
    isTyping: false, inputValue: '',
  }),

  addUserMessage: (text) => {
    const msg: Message = { role: 'user', content: text, time: now() }
    set(state => ({ messages: [...state.messages, msg] }))
  },

  addPersonaMessage: (text) => {
    const msg: Message = { role: 'assistant', content: text, time: now() }
    set(state => ({ messages: [...state.messages, msg] }))
  },

  updateEngagement: (flow) => {
    const { engagement } = get()
    let next = engagement
    if (flow === 'good') next = Math.min(100, next + 5)
    else if (flow === 'ok') next = Math.max(0, next - 2)
    else if (flow === 'bad') next = Math.max(0, next - 15)
    const entry: EngagementEntry = { flow, engagement: next }
    set(state => ({ engagement: next, engagementLog: [...state.engagementLog, entry] }))
  },

  endConversation: () => set({ ended: true }),
  setTyping: (v) => set({ isTyping: v }),
  setEngagementVisible: (v) => set({ engagementVisible: v }),
  setInputValue: (v) => set({ inputValue: v }),
  incrementHelp: () => set(state => ({ helpCount: state.helpCount + 1 })),
  setEvaluation: (ev) => set({ evaluation: ev }),
  markSessionSaved: () => set({ sessionSaved: true }),
  setHasHydrated: (v) => set({ _hasHydrated: v }),

  processPersonaReply: async (token) => {
    const state = get()
    const reply = await requestPersonaReply(state.scenario!.code, state.engagement, state.messages, getCorrectionLevel(), token)

    get().updateEngagement(reply.flow)

    // Live corrections belong to the user's last message
    if (reply.fixes?.length) {
      set(st => {
        const i = st.messages.map(m => m.role).lastIndexOf('user')
        if (i < 0) return {}
        const messages = [...st.messages]
        messages[i] = { ...messages[i], fixes: reply.fixes }
        return { messages }
      })
    }

    const parts = reply.messages
    for (let i = 0; i < parts.length; i++) {
      set({ isTyping: true })
      await sleep(typingDelay(parts[i]))
      set({ isTyping: false })
      get().addPersonaMessage(parts[i])
      if (i < parts.length - 1) await sleep(350)
    }

    if (reply.end || get().engagement <= 0) get().endConversation()
  },

  sendPersonaOpening: async (_token: string) => {
    const s = get().scenario!
    if (!s.openings.length) return
    const msgs = s.openings[Math.floor(Math.random() * s.openings.length)]
    for (let i = 0; i < msgs.length; i++) {
      set({ isTyping: true })
      await sleep(typingDelay(msgs[i]))
      set({ isTyping: false })
      get().addPersonaMessage(msgs[i])
      if (i < msgs.length - 1) await sleep(350)
    }
  },

  reset: () => set({
    scenario: null, messages: [], engagement: 70, engagementLog: [],
    helpCount: 0, startTime: null, ended: false,
    engagementVisible: false, evaluation: null, sessionSaved: false,
    isTyping: false, inputValue: '',
  }),
}), {
  name: 'eng_chat_session',
  storage: createJSONStorage(() => sessionStorage),
  partialize: (state) => ({
    scenario: state.scenario,
    messages: state.messages,
    engagement: state.engagement,
    engagementLog: state.engagementLog,
    helpCount: state.helpCount,
    startTime: state.startTime,
    ended: state.ended,
    engagementVisible: state.engagementVisible,
    evaluation: state.evaluation,
    sessionSaved: state.sessionSaved,
  }),
  // Called with the pre-hydration state; the returned fn runs after rehydration (success or error)
  onRehydrateStorage: (pre) => () => { pre.setHasHydrated(true) },
}))

// True once the persisted store has been rehydrated from sessionStorage (always false during SSR)
export function useChatHydrated() {
  return useChatStore(s => s._hasHydrated)
}
