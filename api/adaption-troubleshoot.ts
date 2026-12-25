/**
 * Serverless API proxy for FuseRay Agent 2 (Fault Troubleshooter) -> Adaption API.
 * Keeps ADAPTION_API_KEY secure on the server when deployed (e.g., Vercel Functions).
 */

interface ReqLike {
  method?: string
  body?: unknown
}

interface ResLike {
  status: (code: number) => ResLike
  json: (body: unknown) => void
}

export default async function handler(req: ReqLike, res: ResLike) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.ADAPTION_API_KEY
  const apiUrl =
    process.env.ADAPTION_API_URL ?? 'https://api.adaption.ai/v1/chat/completions'
  const model = process.env.ADAPTION_MODEL ?? 'adaption-default'

  if (!apiKey) {
    res.status(503).json({
      error: 'ADAPTION_API_KEY not configured — client will use deterministic fallback',
    })
    return
  }

  try {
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
          {
            role: 'system',
            content:
              'You are FuseRay Agent 2 (Fault Troubleshooter), an IEC 60364 / PUIL vocational electrical mentor. Return strict JSON with keys: rootCauseEn, rootCauseId, and steps (array of {id, actionEn, actionId, focusPins}).',
          },
          {
            role: 'user',
            content: JSON.stringify(req.body),
          },
        ],
      }),
    })

    if (!upstream.ok) {
      res.status(502).json({ error: `Adaption upstream status ${upstream.status}` })
      return
    }

    const payload = (await upstream.json()) as {
      choices?: Array<{ message?: { content?: string } }>
    }
    const rawContent = payload.choices?.[0]?.message?.content
    if (!rawContent) {
      res.status(502).json({ error: 'Empty Adaption response' })
      return
    }

    res.status(200).json(JSON.parse(rawContent))
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Adaption proxy error',
    })
  }
}
