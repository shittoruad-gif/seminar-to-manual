import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })

    const { manual, field, count = 5 } = await req.json()

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: `あなたは${field}の教育専門家です。施術マニュアルの内容に基づいて復習クイズを作成してください。

以下のJSON形式で${count}問作成してください：
[
  {
    "question": "質問文",
    "options": ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
    "correctIndex": 0,
    "explanation": "正解の解説"
  }
]

ルール：
- 実践的な内容を問う（暗記ではなく理解を確認）
- 禁忌や注意点に関する問題を1問以上含める
- 選択肢は4つ
- JSON形式のみで返答（他のテキストは不要）`,
        messages: [{
          role: 'user',
          content: manual.slice(0, 4000),
        }],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return NextResponse.json({ error: err.error?.message || 'エラー' }, { status: res.status })
    }

    const data = await res.json()
    const text = data.content?.[0]?.text || '[]'
    const jsonMatch = text.match(/\[[\s\S]*\]/)
    let questions = []
    if (jsonMatch) {
      try { questions = JSON.parse(jsonMatch[0]) } catch {}
    }

    return NextResponse.json({ questions })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
