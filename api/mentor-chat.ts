/**
 * Multi-Provider Serverless API proxy for FuseRay Interactive Socratic Mentor ("Ask AI Electrician").
 * Reads the live board manifest (components, pins, wires, simulation state, skill tier)
 * and guides students using Socratic electrical coaching without leaking raw answer keys blindly.
 * Supports ADAPTION_API_KEY (primary) and GEMINI_API_KEY (fallback via Gemini Helium Interactions API).
 */

interface ReqLike {
  method?: string
  body?: unknown
}

interface ResLike {
  status: (code: number) => ResLike
  json: (body: unknown) => void
}

const SOCRATIC_SYSTEM_PROMPT =
  'You are FuseRay Socratic AI Electrician, a warm, safety-first IEC 60364 / PUIL 2011 vocational electrical mentor. ' +
  'You receive the student question, recent chat history, skillTier (beginner/student/technician), locale (en/id), optional activeScenario (practical lighting exercise & remaining checks), and the EXACT live circuit netlist + solver diagnostics. ' +
  'RULES:\n' +
  '1. Answer in the requested locale ("en" = clear English; "id" = natural Bahasa Indonesia).\n' +
  '2. Ground every reference strictly in real components & pins present in the manifest (format "componentId:pinId"). NEVER hallucinate components or pins.\n' +
  '3. Use live sim.diagnostics (e.g., OPEN_NEUTRAL, SWITCH_IS_OFF, OPEN_PHASE, SAME_POTENTIAL_PHASE, SOCKET_UNGROUNDED) and activeScenario checklist items whenever present.\n' +
  '4. Use Socratic coaching: explain the physical principle concisely (2-4 sentences) and end with 1 guiding question (socraticQuestion) so the learner thinks like an electrician instead of blindly copying.\n' +
  '5. Always prioritize K3 electrical safety (shutting off MCB before wiring, mandatory PE earth, switching Phase never Neutral, Red L1 / Blue N / Green-Yellow PE).\n' +
  '6. Return strict JSON with keys: answer, socraticQuestion, focusPins (array of "componentId:pinId"), suggestedTool ("testpen"|"avo"|"guide"|"mcb"|""), referencedRule (short IEC/PUIL rule tag).'

const SOCRATIC_JSON_SCHEMA = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    socraticQuestion: { type: 'string' },
    focusPins: {
      type: 'array',
      items: { type: 'string' },
    },
    suggestedTool: {
      type: 'string',
      enum: ['', 'testpen', 'avo', 'guide', 'mcb'],
    },
    referencedRule: { type: 'string' },
  },
  required: ['answer', 'socraticQuestion', 'focusPins', 'suggestedTool', 'referencedRule'],
}

function extractGeminiInteractionText(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null
  const record = payload as {
    steps?: Array<{
      type?: string
      content?: Array<{ type?: string; text?: string }>
    }>
    outputs?: Array<{ type?: string; text?: string }>
  }

  if (Array.isArray(record.steps)) {
    for (let i = record.steps.length - 1; i >= 0; i--) {
      const step = record.steps[i]
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        const text = step.content
          .filter((c) => c.type === 'text' && typeof c.text === 'string')
          .map((c) => c.text)
          .join('')
          .trim()
        if (text) return text
      }
    }
  }

  if (Array.isArray(record.outputs)) {
    const text = record.outputs
      .filter((o) => o.type === 'text' && typeof o.text === 'string')
      .map((o) => o.text)
      .join('')
      .trim()
    if (text) return text
  }

  return null
}

async function callAdaptionChat(
  body: unknown,
  apiKey: string,
): Promise<Record<string, unknown> | null> {
  const apiUrl =
    process.env.ADAPTION_API_URL ?? 'https://api.adaption.ai/v1/chat/completions'
  const model = process.env.ADAPTION_MODEL ?? 'adaption-default'

  const upstream = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SOCRATIC_SYSTEM_PROMPT },
        { role: 'user', content: JSON.stringify(body) },
      ],
    }),
  })

  if (!upstream.ok) return null
  const payload = (await upstream.json()) as {
    choices?: Array<{ message?: { content?: string } }>
  }
  const rawContent = payload.choices?.[0]?.message?.content
  if (!rawContent) return null
  const parsed = JSON.parse(rawContent) as Record<string, unknown>
  return { ...parsed, provider: 'adaption-api' }
}

async function callGeminiChat(
  body: unknown,
  apiKey: string,
): Promise<Record<string, unknown> | null> {
  const model = process.env.GEMINI_MODEL ?? 'gemini-helium'
  const upstream = await fetch(
    'https://generativelanguage.googleapis.com/v1/interactions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model,
        store: false,
        system_instruction: SOCRATIC_SYSTEM_PROMPT,
        input: JSON.stringify(body),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: SOCRATIC_JSON_SCHEMA,
        },
      }),
    },
  )

  if (!upstream.ok) return null
  const payload = await upstream.json()
  const rawText = extractGeminiInteractionText(payload)
  if (!rawText) return null
  const parsed = JSON.parse(rawText) as Record<string, unknown>
  return { ...parsed, provider: 'gemini-live' }
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const adaptionKey = process.env.ADAPTION_API_KEY
  const geminiKey = process.env.GEMINI_API_KEY

  if (!adaptionKey && !geminiKey) {
    res.status(200).json({
      fallback: true,
      reason: 'No live AI provider key configured; using local circuit-grounded Socratic mentor',
    })
    return
  }

  try {
    if (adaptionKey) {
      const adaptionResult = await callAdaptionChat(req.body, adaptionKey)
      if (adaptionResult) {
        res.status(200).json(adaptionResult)
        return
      }
    }

    if (geminiKey) {
      const geminiResult = await callGeminiChat(req.body, geminiKey)
      if (geminiResult) {
        res.status(200).json(geminiResult)
        return
      }
    }

    res.status(200).json({
      fallback: true,
      reason: 'Upstream AI providers unavailable; falling back to local Socratic mentor',
    })
  } catch (err) {
    res.status(200).json({
      fallback: true,
      reason: err instanceof Error ? err.message : 'Socratic proxy network fallback',
    })
  }
}
