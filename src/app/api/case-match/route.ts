import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })

    const { patient, seminars } = await req.json()
    // patient: { age, gender, mainComplaint, details }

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
        system: `あなたは施術の専門家です。患者情報とセミナーで学んだテクニックを照合し、最適な施術プランを提案してください。

回答形式:
## 推奨施術プラン
1. **第一選択テクニック**（セミナー名）
   - 理由
   - 期待される効果
2. **補助テクニック**（あれば）

## 施術手順
1. 評価・検査
2. 施術ステップ
3. 確認・アフターケア

## 注意事項
- この患者に特有のリスクや禁忌
- 改善が見られない場合の次のステップ

必ずセミナーの内容に基づいて回答し、セミナーでカバーされていない領域は明記してください。`,
        messages: [{
          role: 'user',
          content: `【患者情報】
年齢: ${patient.age}
性別: ${patient.gender}
主訴: ${patient.mainComplaint}
詳細: ${patient.details}

【セミナー内容】
${seminarContext}`,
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
