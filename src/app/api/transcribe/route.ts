import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 300 // 5 minutes
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    const engine = formData.get('engine') as string

    if (!file) {
      return NextResponse.json({ error: 'ファイルが選択されていません' }, { status: 400 })
    }

    if (engine === 'gemini') {
      return await transcribeWithGemini(req, file)
    } else {
      return await transcribeWithWhisper(req, file)
    }
  } catch (e: any) {
    console.error('Transcribe error:', e)
    return NextResponse.json({ error: e.message || '文字起こしに失敗しました' }, { status: 500 })
  }
}

async function transcribeWithWhisper(req: NextRequest, file: File) {
  const apiKey = req.headers.get('x-openai-key')
  if (!apiKey) {
    return NextResponse.json({ error: 'OpenAI APIキーが必要です' }, { status: 401 })
  }

  // Whisper API has a 25MB limit, so we send audio directly
  // For larger files, we'd need to split them
  const fileBuffer = Buffer.from(await file.arrayBuffer())

  // If file is larger than 25MB, we need to handle chunking
  // For now, send directly and let the API handle it
  const formData = new FormData()
  const blob = new Blob([fileBuffer], { type: file.type })
  formData.append('file', blob, file.name)
  formData.append('model', 'whisper-1')
  formData.append('language', 'ja')
  formData.append('response_format', 'text')

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
    },
    body: formData,
  })

  if (!res.ok) {
    const errText = await res.text()
    let message = '文字起こしに失敗しました'
    try {
      const errJson = JSON.parse(errText)
      message = errJson.error?.message || message
    } catch {}

    if (res.status === 413 || message.includes('size')) {
      message = 'ファイルサイズが大きすぎます（Whisper APIの上限は25MBです）。Geminiエンジンをお試しください。'
    }

    return NextResponse.json({ error: message }, { status: res.status })
  }

  const transcript = await res.text()
  return NextResponse.json({ transcript })
}

async function transcribeWithGemini(req: NextRequest, file: File) {
  const apiKey = req.headers.get('x-gemini-key')
  if (!apiKey) {
    return NextResponse.json({ error: 'Gemini APIキーが必要です' }, { status: 401 })
  }

  const fileBuffer = Buffer.from(await file.arrayBuffer())
  const base64Data = fileBuffer.toString('base64')

  // Determine MIME type
  let mimeType = file.type
  if (!mimeType) {
    const ext = file.name.split('.').pop()?.toLowerCase()
    const mimeMap: Record<string, string> = {
      mp4: 'video/mp4',
      mov: 'video/quicktime',
      webm: 'video/webm',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      m4a: 'audio/mp4',
      ogg: 'audio/ogg',
    }
    mimeType = mimeMap[ext || ''] || 'video/mp4'
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: 'この動画/音声の内容を日本語で正確に文字起こししてください。話者の発言をそのまま書き起こしてください。要約ではなく、発言内容の忠実な書き起こしをお願いします。',
            },
          ],
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 8192,
        },
      }),
    }
  )

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}))
    const message = errData.error?.message || '文字起こしに失敗しました'
    return NextResponse.json({ error: message }, { status: res.status })
  }

  const data = await res.json()
  const transcript = data.candidates?.[0]?.content?.parts?.[0]?.text || ''

  if (!transcript) {
    return NextResponse.json({ error: '文字起こし結果が空でした' }, { status: 500 })
  }

  return NextResponse.json({ transcript })
}
