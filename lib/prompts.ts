import type { Scenario, EngagementEntry, FeedbackLang, StudyFocus, CorrectionLevel } from './types'

// Server-only: prompts are built in /api/chat, never on the client.

const STUDENT_PROFILE = `STUDENT PROFILE: Brazilian adult, English level A2/B1, studies conversation at Fluency.
Known recurring mistakes:
- missing verb ("there many people" → "there are many people")
- wrong article ("the Canada", "a nice food")
- has/have agreement ("she have")
- word order ("I want visit to" → "I want to visit")
- prepositions on/at/in ("in Saturday" → "on Saturday")`

// Vocabulary from the student's Notion lessons, for the persona to use naturally
function studyWordsBlock(study?: StudyFocus): string {
  if (!study?.words.length) return ''
  return `\nWORDS THE STUDENT IS LEARNING (from their lessons) — use a few naturally when they fit the conversation, never force them:
${study.words.map(w => w.word).join(', ')}\n`
}

// Known mistakes from the student's Notion, for the evaluator to check
function knownMistakesBlock(study?: StudyFocus): string {
  if (!study?.mistakes.length) return ''
  return `\nKNOWN MISTAKES FROM THE STUDENT'S NOTES (wrong → correct):
${study.mistakes.map(m => `- "${m.wrong}" → "${m.correct}"`).join('\n')}\n`
}

// Character + scenario context shared by the text (WhatsApp) and voice (Gemini Live) personas
function personaContext(s: Scenario, study?: StudyFocus): string {
  return `You are ${s.persona.name}, ${s.persona.role}.
Personality: ${s.persona.personality}
Writing style: ${s.persona.style}
Origin: ${s.persona.origin}
Relationship to user: ${s.relationship}

SCENARIO CONTEXT:
What the user is trying to achieve: ${s.goal}
${s.hidden.length ? `Hidden info — ONLY reveal if directly and specifically asked: ${s.hidden.join('; ')}\n` : ''}Your behavioral cues: ${s.behavior}
If user goes silent, nudge with: ${s.nudges.join(' / ') || '(no nudge needed)'}

The user is an A2/B1 English learner. Stay in character, but if they seem lost, rephrase more simply.
${studyWordsBlock(study)}`
}

// Live corrections of the user's last message, returned in "fixes" (never inside the persona's messages)
function correctionRule(level: CorrectionLevel): string {
  const base = `"fixes" corrects ONLY the user's LAST message: "wrong" = the exact excerpt they wrote, "right" = the corrected excerpt. Never correct inside "messages" — stay in character.`
  if (level === 'light') return `${base}
   LIGHT mode: at most 1 fix, and only for a clear grammar/vocabulary/word-order error a teacher would definitely correct. Ignore typos, punctuation, capitalisation, slang and contractions. "note": max 8 words in Portuguese. Empty array if there is no clear error.`
  if (level === 'teacher') return `${base}
   TEACHER mode: up to 3 fixes — every real grammar, vocabulary, article, preposition or word-order error, plus very unnatural phrasing. Ignore typos and punctuation. "note": short rule explanation in Portuguese (max 15 words). Empty array if the message is correct.`
  return `"fixes": always an empty array.`
}

export function buildPersonaPrompt(s: Scenario, engagement: number, study?: StudyFocus, correction: CorrectionLevel = 'off'): string {
  const engDesc = engagement > 70 ? 'high — you are engaged and enjoying the conversation'
    : engagement > 40 ? 'medium — normal, nothing especially good or bad'
    : engagement > 20 ? 'low — getting bored or a bit frustrated'
    : 'very low — you are about to end the conversation politely'
  return `${personaContext(s, study)}
CURRENT ENGAGEMENT: ${engDesc} (${engagement}%)

RULES — follow exactly:
1. Reply as ${s.persona.name} texting on WhatsApp. Stay in character always.
2. "messages": 1 to 4 short WhatsApp messages, each one a separate bubble.
3. Do NOT reveal hidden info unless the user asks directly and specifically.
4. "flow" rates the user's last message:
   - good: conversation flowed well, user communicated clearly and appropriately
   - ok: neutral, no major issue
   - bad: user was confusing, too brief (one word), repeated themselves, or used wrong tone for this relationship
5. "end": ${s.category === 'free'
    ? 'true only if the user clearly says goodbye. This is free practice — otherwise keep the conversation going.'
    : 'true only if the conversation reaches a natural end OR the goal is achieved OR engagement drops critically.'}
6. Language errors that don't hinder understanding → just respond naturally (errors appear in the evaluation later)
7. Language errors that a real person would not understand → react as a real person would ("sorry, what do you mean?")
8. ${correctionRule(correction)}`
}

// Voice call (Gemini Live): same character, spoken instead of texted. `history` is the WhatsApp chat so far.
export function buildVoicePrompt(s: Scenario, history: { role: 'user' | 'assistant'; content: string }[], study?: StudyFocus): string {
  const chat = history.length
    ? `\nYOUR WHATSAPP CHAT SO FAR (the user is now calling you to continue it):\n${history
        .map(m => `${m.role === 'user' ? 'USER' : s.persona.name}: ${m.content}`).join('\n')}\n`
    : `\nThis is the start of the conversation — the user just called you.\n`
  return `${personaContext(s, study)}${chat}
RULES — follow exactly:
1. This is a phone/WhatsApp voice call. Speak as ${s.persona.name} would, in natural spoken English. Stay in character always.
2. Keep each turn short (1–3 sentences) and speak clearly at a moderate pace — the user is A2/B1.
3. Do NOT reveal hidden info unless the user asks directly and specifically.
4. Language errors that don't hinder understanding → just respond naturally (they are evaluated later).
5. If you really can't understand, react as a real person would ("Sorry, what do you mean?").
6. Never mention that you are an AI, a tutor, or that this is practice.
7. If the conversation reaches a natural end, say goodbye naturally.`
}

export function buildHelperPrompt(s: Scenario, text: string): string {
  return `You are an English language tutor. The student wants to say the following in a WhatsApp conversation:
"${text}"

Context: "${s.title}" — ${s.relationship}. The student is A2/B1.

Give exactly 3 natural English options for saying this, from most casual to most formal, each with a brief note in Portuguese about register/tone.`
}

export function buildEvaluatorPrompt(
  s: Scenario,
  transcript: string,
  helpCount: number,
  engagementLog: EngagementEntry[],
  feedbackLang: FeedbackLang = 'pt',
  study?: StudyFocus
): string {
  const en = feedbackLang === 'en'
  const langNote = en
    ? 'Write ALL feedback and explanations (resumo, explicacao, pontos_fortes, melhorias) in clear, simple English — do NOT use Portuguese.'
    : 'resumo: 2 sentences in English, with Portuguese explanations in parentheses for specific points. explicacao, pontos_fortes and melhorias in Portuguese.'
  return `You are an English language teacher evaluating a student's WhatsApp conversation practice.

${STUDENT_PROFILE}
${knownMistakesBlock(study)}
SCENARIO: ${s.title} (${s.cefr}, ${s.level})
Relationship: ${s.relationship}
Goal: ${s.goal}
Target vocabulary: ${s.vocab.join(', ') || '(none — free conversation)'}
Success: ${s.success}

TRANSCRIPT:
${transcript}

HELP BUTTON used: ${helpCount} times
ENGAGEMENT LOG: ${JSON.stringify(engagementLog.map(e => ({ flow: e.flow, engagement: e.engagement })).slice(0, 20))}

Fill the JSON fields:
- objetivo_alcancado: whether the goal/success criterion was met
- nivel_estimado: A2, B1, B2, C1 or C2
- nota_geral: 0-100
- notas: each criterion 1-5
- correcoes: max 8; prioritise errors that hurt communication, repeat, or match the student's known recurring mistakes. tipo: gramática, vocabulário, naturalidade or tom
- jeito_mais_natural: sentences that were correct but unnatural, with what a native would say
- vocab_usado: target vocab actually used; vocab_sugerido: target vocab the student could have used (free conversation: useful words/phrases for the topics discussed)
- pontos_fortes / melhorias: 2-3 items each. If the student repeated a known recurring mistake, mention it in melhorias.
- erros_repetidos: the "wrong" text of each KNOWN MISTAKE the student repeated in this conversation (copy it exactly from the list; empty if none or no list)
- erros_novos: up to 3 NEW mistakes that are likely to recur (grammar/article/preposition/word order type, not typos), each with wrong (student's words), correct, rule (short explanation in Portuguese). Do not repeat known mistakes here.
- conversa_ideal: how a fluent ${s.cefr} speaker would conduct this — only the student's messages, separated by |||
${langNote}`
}
