import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) {
      return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })
    }

    const { question, transcript, manual, field } = await req.json()

    if (!question) {
      return NextResponse.json({ error: '質問を入力してください' }, { status: 400 })
    }

    const systemPrompt = `あなたは${field}の分野に精通した施術の専門家アシスタントです。
ユーザーが受講したセミナーの内容に基づいて質問に回答してください。

セミナーの文字起こし内容と、それを元に作成した施術マニュアルが提供されます。
これらの情報を踏まえて、実践的で具体的なアドバイスを提供してください。

回答のルール：
- セミナー内容に基づいて回答してください
- セミナーで言及されていない内容は「セミナーでは言及されていませんが…」と前置きしてください
- 施術の安全性に関わる注意点は必ず含めてください
- 簡潔かつ実践的に回答してください`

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
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: `【セミナーの文字起こし（抜粋）】
${transcript.slice(0, 8000)}

【生成された施術マニュアル】
${manual.slice(0, 4000)}

【質問】
${question}`,
        }],
      }),
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      return NextResponse.json({ error: errData.error?.message || '回答生成に失敗しました' }, { status: res.status })
    }

    const data = await res.json()
    const answer = data.content?.[0]?.text || ''

    return NextResponse.json({ answer })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'エラーが発生しました' }, { status: 500 })
  }
}
