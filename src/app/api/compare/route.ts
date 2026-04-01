import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })

    const { seminars } = await req.json()
    // seminars: Array<{ title, field, manual }>

    const seminarContext = seminars.map((s: any, i: number) =>
      `【セミナー${i + 1}: ${s.title}】\n${s.manual.slice(0, 3000)}`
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
        system: `複数のセミナーのテクニックを比較分析してください。

以下の観点で比較表を作成:
1. **共通点**: 両方のセミナーで共通するアプローチ
2. **相違点**: アプローチの違い、対象の違い
3. **それぞれの強み**: 各テクニックが特に有効な場面
4. **併用の可能性**: 組み合わせて使う場合の提案
5. **使い分けの指針**: どの患者にどちらが適切か

実践的な視点で比較してください。`,
        messages: [{
          role: 'user',
          content: seminarContext,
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
