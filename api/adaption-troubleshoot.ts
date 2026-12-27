/**
 * Multi-Provider Serverless API proxy for FuseRay Agent 2 (Fault Troubleshooter).
 * Primary: Adaption API (ADAPTION_API_KEY).
 * Seamless Fallback: Google Gemini API (GEMINI_API_KEY, default model: gemini-helium)
 * using the v1 Interactions API with strict JSON Schema structured output.
 */

interface ReqLike {
  method?: string
  body?: unknown
}

interface ResLike {
  status: (code: number) => ResLike
  json: (body: unknown) => void
}

const TROUBLESHOOT_SYSTEM_PROMPT =
  'You are FuseRay Agent 2 (Fault Troubleshooter), an IEC 60364 / PUIL 2011 vocational electrical mentor. ' +
  'Ground every pin ID strictly in the provided components manifest (format "componentId:pinId"). Never invent pins. ' +
  'Use the provided violations, live diagnostics (OPEN_NEUTRAL, OPEN_PHASE, SWITCH_IS_OFF, SAME_POTENTIAL_PHASE, SOCKET_UNGROUNDED), and activeScenario progress when present. Use Red (L1), Blue (N), Green-Yellow (PE) for 1-phase lighting guidance. ' +
  'Adapt explanation clarity to skillTier (beginner = plain everyday words; student/technician = precise IEC/PUIL terminology). ' +
  'Return strict JSON with keys: rootCauseEn, rootCauseId, and steps (array of {id, actionEn, actionId, focusPins}).'

const TROUBLESHOOT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    rootCauseEn: { type: 'string' },
    rootCauseId: { type: 'string' },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          actionEn: { type: 'string' },
          actionId: { type: 'string' },
          focusPins: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['id', 'actionEn', 'actionId', 'focusPins'],
      },
    },
  },
  required: ['rootCauseEn', 'rootCauseId', 'steps'],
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

async function callAdaptionTroubleshoot(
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
        { role: 'system', content: TROUBLESHOOT_SYSTEM_PROMPT },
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

async function callGeminiTroubleshoot(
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
        system_instruction: TROUBLESHOOT_SYSTEM_PROMPT,
        input: JSON.stringify(body),
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: TROUBLESHOOT_JSON_SCHEMA,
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
      reason: 'No live AI provider key configured; client will use deterministic solver',
    })
    return
  }

  try {
    if (adaptionKey) {
      const adaptionResult = await callAdaptionTroubleshoot(req.body, adaptionKey)
      if (adaptionResult) {
        res.status(200).json(adaptionResult)
        return
      }
    }

    if (geminiKey) {
      const geminiResult = await callGeminiTroubleshoot(req.body, geminiKey)
      if (geminiResult) {
        res.status(200).json(geminiResult)
        return
      }
    }

    res.status(200).json({
      fallback: true,
      reason: 'Upstream providers returned empty/non-200; falling back safely',
    })
  } catch (err) {
    res.status(200).json({
      fallback: true,
      reason: err instanceof Error ? err.message : 'Proxy network fallback',
    })
  }
}
