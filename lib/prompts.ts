import type { Scenario, EngagementEntry } from './types'

export function buildPersonaPrompt(s: Scenario, engagement: number): string {
  const engDesc = engagement > 70 ? 'high — you are engaged and enjoying the conversation'
    : engagement > 40 ? 'medium — normal, nothing especially good or bad'
    : engagement > 20 ? 'low — getting bored or a bit frustrated'
    : 'very low — you are about to end the conversation politely'
  return `You are ${s.persona.name}, ${s.persona.role}.
Personality: ${s.persona.personality}
Writing style: ${s.persona.style}
Origin: ${s.persona.origin}
Relationship to user: ${s.relationship}

SCENARIO CONTEXT:
What the user is trying to achieve: ${s.goal}
Hidden info — ONLY reveal if directly and specifically asked: ${s.hidden.join('; ')}
Your behavioral cues: ${s.behavior}
If user goes silent, nudge with: ${s.nudges.join(' / ') || '(no nudge needed)'}

CURRENT ENGAGEMENT: ${engDesc} (${engagement}%)

RULES — follow exactly:
1. Reply as ${s.persona.name} texting on WhatsApp. Stay in character always.
2. Multiple short messages: separate with ||| (NOT newlines or line breaks). Typical WhatsApp style.
3. Do NOT reveal hidden info unless the user asks directly and specifically.
4. End EVERY reply with exactly one tag: [FLOW:good], [FLOW:ok], or [FLOW:bad]
   - good: conversation flowed well, user communicated clearly and appropriately
   - ok: neutral, no major issue
   - bad: user was confusing, too brief (one word), repeated themselves, or used wrong tone for this relationship
5. If conversation reaches a natural end OR the goal is achieved OR engagement drops critically: end with [END] after [FLOW:xxx]
6. Language errors that don't hinder understanding → just respond naturally (errors appear in the evaluation later)
7. Language errors that a real person would not understand → react as a real person would ("sorry, what do you mean?")`
}

export function buildEvaluatorPrompt(
  s: Scenario,
  transcript: string,
  helpCount: number,
  engagementLog: EngagementEntry[],
  feedbackLang: 'pt' | 'en' = 'pt'
): string {
  const en = feedbackLang === 'en'
  const resumoSpec = en
    ? '2 sentences in English summarising performance. Explain specific points in simple English (no Portuguese).'
    : '2 sentences in English summarising performance. Add Portuguese explanations in parentheses for specific points.'
  const explicacaoSpec = en ? 'short explanation in simple English' : 'short Portuguese explanation'
  const fortesSpec = en ? '2-3 strengths in English' : '2-3 strengths in Portuguese'
  const melhoriasSpec = en ? '2-3 improvements in English' : '2-3 improvements in Portuguese'
  const langNote = en
    ? 'Write ALL feedback and explanations (resumo, explicacao, pontos_fortes, melhorias) in clear, simple English — do NOT use Portuguese. Keep the JSON keys exactly as shown.'
    : 'Feedback/explanations in Portuguese.'
  return `You are an English language teacher evaluating a student's WhatsApp conversation practice.

SCENARIO: ${s.title} (${s.cefr}, ${s.level})
Relationship: ${s.relationship}
Goal: ${s.goal}
Target vocabulary: ${s.vocab.join(', ')}
Success: ${s.success}

TRANSCRIPT:
${transcript}

HELP BUTTON used: ${helpCount} times
ENGAGEMENT LOG: ${JSON.stringify(engagementLog.map(e => ({ flow: e.flow, engagement: e.engagement })).slice(0, 20))}

Return ONLY valid JSON (no markdown, no extra text):
{
  "objetivo_alcancado": true or false,
  "nivel_estimado": "A2|B1|B2|C1|C2",
  "nota_geral": 0-100,
  "notas": {"gramatica":1-5,"vocabulario":1-5,"naturalidade":1-5,"clareza":1-5,"tom_adequado":1-5},
  "resumo": "${resumoSpec}",
  "correcoes": [{"original":"...","corrigido":"...","explicacao":"${explicacaoSpec}","tipo":"gramática|vocabulário|naturalidade|tom"}],
  "jeito_mais_natural": [{"original":"...","nativo_diria":"..."}],
  "vocab_usado": ["words from target vocab actually used"],
  "vocab_sugerido": ["target vocab words the student could have used"],
  "pontos_fortes": ["${fortesSpec}"],
  "melhorias": ["${melhoriasSpec}"],
  "conversa_ideal": "How a fluent ${s.cefr} speaker would conduct this — only the student's messages, separated by |||"
}
Max 8 corrections. Prioritise errors that hurt communication or repeat. ${langNote}`
}
