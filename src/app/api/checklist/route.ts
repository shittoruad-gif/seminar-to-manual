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
        max_tokens: 4096,
        system: `あなたは${field}の施術の専門家です。施術マニュアルから、実際の施術時に使えるチェックリストを作成してください。

JSON形式で返してください：
{
  "title": "チェックリストのタイトル",
  "sections": [
    {
      "name": "セクション名（例: 施術前準備）",
      "items": [
        { "text": "チェック項目", "important": true/false }
      ]
    }
  ]
}

ルール：
- 施術前準備、施術手順、施術後確認の3セクション以上
- 安全に関わる項目はimportant: trueに
- 簡潔で現場ですぐ使える表現
- JSON形式のみで返答`,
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
    const text = data.content?.[0]?.text || '{}'
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    let checklist = { title: '', sections: [] }
    if (jsonMatch) {
      try { checklist = JSON.parse(jsonMatch[0]) } catch {}
    }

    return NextResponse.json({ checklist })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
