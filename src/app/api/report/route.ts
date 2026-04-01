import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })

    const { patient, technique, field } = await req.json()

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2048,
        system: `あなたは${field}の施術記録の作成を支援するアシスタントです。
SOAP形式の施術レポートテンプレートを作成してください。

フォーマット:
**日付**: （空欄）
**患者名**: （空欄）

**S（主観的情報）**
- 患者の訴え

**O（客観的情報）**
- 検査・評価結果
- 姿勢観察

**A（評価）**
- 分析・問題点

**P（計画）**
- 実施した施術内容
- 次回の計画
- ホームエクササイズ

実際の施術記録に使えるテンプレートとして、具体的な記入例を含めてください。`,
        messages: [{
          role: 'user',
          content: `患者: ${patient.age}歳 ${patient.gender} 主訴: ${patient.mainComplaint}
使用テクニック: ${technique}`,
        }],
      }),
    })

    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return NextResponse.json({ error: err.error?.message || 'エラー' }, { status: res.status })
    }

    const data = await res.json()
    return NextResponse.json({ report: data.content?.[0]?.text || '' })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
