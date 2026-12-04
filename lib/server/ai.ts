import OpenAI from 'openai'
import type { ChatCompletionMessageParam as ChatMessageParam } from 'openai/resources/chat/completions'
import type { Scenario, EngagementEntry, FeedbackLang, PersonaReply, HelpSuggestion, Evaluation, StudyFocus, CorrectionLevel } from '@/lib/types'
import { buildPersonaPrompt, buildHelperPrompt, buildEvaluatorPrompt } from '@/lib/prompts'
import { mergeConsecutiveRoles } from '@/lib/utils'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
const CHAT_MODEL = 'gpt-4o-mini'
const EVALUATOR_MODEL = process.env.EVALUATOR_MODEL || 'gpt-4o'

export interface ChatMessage { role: 'user' | 'assistant'; content: string }

type JsonSchema = Record<string, unknown>

const str = { type: 'string' }
const strArr = { type: 'array', items: str }
const int = { type: 'integer' }

function obj(properties: Record<string, unknown>): JsonSchema {
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false }
}

const PERSONA_SCHEMA = obj({
  messages: strArr,
  flow: { type: 'string', enum: ['good', 'ok', 'bad'] },
  end: { type: 'boolean' },
  fixes: { type: 'array', items: obj({ wrong: str, right: str, note: str }) },
})

const HELPER_SCHEMA = obj({
  suggestions: { type: 'array', items: obj({ text: str, note: str }) },
})

const EVALUATION_SCHEMA = obj({
  objetivo_alcancado: { type: 'boolean' },
  nivel_estimado: { type: 'string', enum: ['A2', 'B1', 'B2', 'C1', 'C2'] },
  nota_geral: int,
  notas: obj({ gramatica: int, vocabulario: int, naturalidade: int, clareza: int, tom_adequado: int }),
  resumo: str,
  correcoes: { type: 'array', items: obj({ original: str, corrigido: str, explicacao: str, tipo: str }) },
  jeito_mais_natural: { type: 'array', items: obj({ original: str, nativo_diria: str }) },
  vocab_usado: strArr,
  vocab_sugerido: strArr,
  pontos_fortes: strArr,
  melhorias: strArr,
  conversa_ideal: str,
  erros_repetidos: strArr,
  erros_novos: { type: 'array', items: obj({ wrong: str, correct: str, rule: str }) },
})

async function completeJSON<T>(opts: {
  model: string
  messages: ChatMessageParam[]
  schemaName: string
  schema: JsonSchema
  maxTokens: number
  temperature: number
}): Promise<T> {
  const completion = await openai.chat.completions.create({
    model: opts.model,
    messages: opts.messages,
    max_tokens: opts.maxTokens,
    temperature: opts.temperature,
    response_format: { type: 'json_schema', json_schema: { name: opts.schemaName, strict: true, schema: opts.schema } },
  })
  const content = completion.choices[0]?.message?.content
  if (!content) throw new Error('Empty AI response')
  return JSON.parse(content) as T
}

const MAX_FIXES: Record<CorrectionLevel, number> = { off: 0, light: 1, teacher: 3 }

export async function personaReply(
  s: Scenario,
  engagement: number,
  history: ChatMessage[],
  study?: StudyFocus,
  correction: CorrectionLevel = 'off'
): Promise<PersonaReply> {
  const reply = await completeJSON<PersonaReply>({
    model: CHAT_MODEL,
    messages: [
      { role: 'system', content: buildPersonaPrompt(s, engagement, study, correction) },
      ...mergeConsecutiveRoles(history) as ChatMessageParam[],
    ],
    schemaName: 'persona_reply',
    schema: PERSONA_SCHEMA,
    maxTokens: correction === 'teacher' ? 550 : 400,
    temperature: 0.85,
  })
  reply.messages = reply.messages.map(m => m.trim()).filter(Boolean).slice(0, 4)
  reply.fixes = (reply.fixes ?? [])
    .filter(f => f.wrong.trim() && f.right.trim() && f.wrong.trim() !== f.right.trim())
    .slice(0, MAX_FIXES[correction])
  return reply
}

export async function helperSuggestions(s: Scenario, text: string): Promise<HelpSuggestion[]> {
  const { suggestions } = await completeJSON<{ suggestions: HelpSuggestion[] }>({
    model: CHAT_MODEL,
    messages: [{ role: 'user', content: buildHelperPrompt(s, text) }],
    schemaName: 'help_suggestions',
    schema: HELPER_SCHEMA,
    maxTokens: 350,
    temperature: 0.7,
  })
  return suggestions.slice(0, 3)
}

export async function evaluate(
  s: Scenario,
  history: ChatMessage[],
  helpCount: number,
  engagementLog: EngagementEntry[],
  feedbackLang: FeedbackLang,
  study?: StudyFocus
): Promise<Evaluation> {
  const transcript = history
    .map(m => `${m.role === 'user' ? 'STUDENT' : s.persona.name}: ${m.content}`)
    .join('\n')
  const ev = await completeJSON<Evaluation>({
    model: EVALUATOR_MODEL,
    messages: [{ role: 'user', content: buildEvaluatorPrompt(s, transcript, helpCount, engagementLog, feedbackLang, study) }],
    schemaName: 'evaluation',
    schema: EVALUATION_SCHEMA,
    maxTokens: 2000,
    temperature: 0.3,
  })
  const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)))
  ev.nota_geral = clamp(ev.nota_geral, 0, 100)
  for (const k of Object.keys(ev.notas) as (keyof Evaluation['notas'])[]) ev.notas[k] = clamp(ev.notas[k], 1, 5)
  ev.correcoes = ev.correcoes.slice(0, 8)
  ev.erros_novos = (ev.erros_novos ?? []).slice(0, 3)
  return ev
}
