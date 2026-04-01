import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })

    const { symptom, seminars } = await req.json()
    // seminars: Array<{ id, title, field, manual (truncated) }>

    const seminarContext = seminars.map((s: any, i: number) =>
      `【セミナー${i + 1}: ${s.title}（${s.field}）】\n${s.manual.slice(0, 2000)}`
    ).join('\n\n')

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
        system: `あなたは施術の専門家です。ユーザーが入力した症状に対して、蓄積されたセミナーの内容から最適な施術テクニックを推薦してください。

回答形式:
1. 推奨テクニック名（どのセミナーから）
2. なぜこのテクニックが有効か
3. 施術手順の要約
4. 注意点・禁忌

複数のテクニックが該当する場合は優先度順に最大3つ提案してください。`,
        messages: [{
          role: 'user',
          content: `以下のセミナー内容から「${symptom}」に最適な施術テクニックを教えてください。\n\n${seminarContext}`,
        }],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return NextResponse.json({ error: err.error?.message || 'エラー' }, { status: res.status })
    }

    const data = await res.json()
    return NextResponse.json({ result: data.content?.[0]?.text || '' })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
