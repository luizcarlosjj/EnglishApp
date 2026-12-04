export interface Persona {
  name: string
  origin: string
  age: number
  role: string
  personality: string
  style: string
}

export interface Scenario {
  code: string
  category: 'work' | 'travel' | 'day' | 'social' | 'free'
  level: 'beginner' | 'intermediate' | 'challenging'
  cefr: string
  title: string
  title_pt: string
  emoji: string
  brief: string
  brief_pt: string
  goal: string
  persona: Persona
  relationship: string
  who_starts: 'persona' | 'user'
  openings: string[][]
  hidden: string[]
  behavior: string
  nudges: string[]
  vocab: string[]
  success: string
}

export interface Message {
  role: 'user' | 'assistant'
  content: string
  time: string
  fixes?: Fix[]   // live corrections of this (user) message
}

export type CorrectionLevel = 'off' | 'light' | 'teacher'

export interface Fix {
  wrong: string
  right: string
  note: string
}

export type Flow = 'good' | 'ok' | 'bad'

export interface EngagementEntry {
  flow: Flow
  engagement: number
}

export interface EvaluationScores {
  gramatica: number
  vocabulario: number
  naturalidade: number
  clareza: number
  tom_adequado: number
}

export interface Correction {
  original: string
  corrigido: string
  explicacao: string
  tipo: string
}

export interface NaturalAlternative {
  original: string
  nativo_diria: string
}

export interface Evaluation {
  objetivo_alcancado: boolean
  nivel_estimado: string
  nota_geral: number
  notas: EvaluationScores
  resumo: string
  correcoes: Correction[]
  jeito_mais_natural: NaturalAlternative[]
  vocab_usado: string[]
  vocab_sugerido: string[]
  pontos_fortes: string[]
  melhorias: string[]
  conversa_ideal: string
  erros_repetidos?: string[]   // known mistakes (Notion "Wrong") repeated in this session
  erros_novos?: NewMistake[]   // up to 3 new recurring-type mistakes
}

export interface NewMistake {
  wrong: string
  correct: string
  rule: string
}

export interface StudyDigest {
  vocab: { word: string; translation: string; theme: string; lesson: number | null; status: string }[]
  mistakes: { id: string; wrong: string; correct: string; rule: string; count: number; lastSeen: string }[]
  lessons: { number: number | null; title: string; theme: string; date: string; keyPhrases: string }[]
  themes: string[]
}

export interface Session {
  id: string
  scenario_code: string
  evaluation: Evaluation | null
  help_count: number
  duration_seconds: number
  created_at: string
}

export type FeedbackLang = 'pt' | 'en'

export interface PersonaReply {
  messages: string[]
  flow: Flow
  end: boolean
  fixes: Fix[]
}

export interface HelpSuggestion {
  text: string
  note: string
}

export interface StudyFocus {
  words: StudyDigest['vocab']
  mistakes: StudyDigest['mistakes']
}
