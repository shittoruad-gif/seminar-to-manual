import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })

    const { manual, field } = await req.json()

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        system: `施術マニュアルの内容を分析し、以下のカテゴリでタグを抽出してJSON形式で返してください。

カテゴリ:
- bodyParts: 対象部位（例: "腰椎", "肩関節", "骨盤"）
- symptoms: 対象症状（例: "腰痛", "肩こり", "可動域制限"）
- techniques: テクニック名（例: "モビリゼーション", "矯正", "リリース"）
- difficulty: 難易度（"初級" | "中級" | "上級"）

必ずJSON形式のみで返答してください。説明は不要です。`,
        messages: [{
          role: 'user',
          content: `分野: ${field}\n\n${manual.slice(0, 3000)}`,
        }],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return NextResponse.json({ error: err.error?.message || 'エラー' }, { status: res.status })
    }

    const data = await res.json()
    const text = data.content?.[0]?.text || '{}'

    // Extract JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    let tags = { bodyParts: [], symptoms: [], techniques: [], difficulty: '中級' }
    if (jsonMatch) {
      try { tags = JSON.parse(jsonMatch[0]) } catch {}
    }

    return NextResponse.json({ tags })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
