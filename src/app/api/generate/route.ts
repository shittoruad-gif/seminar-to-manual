import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 120
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-anthropic-key')
    if (!apiKey) {
      return NextResponse.json({ error: 'Anthropic APIキーが必要です' }, { status: 401 })
    }

    const { transcript, field } = await req.json()

    if (!transcript) {
      return NextResponse.json({ error: '文字起こしテキストが必要です' }, { status: 400 })
    }

    const systemPrompt = `あなたは${field}の分野に精通した施術の専門家です。
セミナーの文字起こしテキストを受け取り、実際の施術現場で使える実践的なマニュアルを作成してください。

以下の構成でマニュアルを作成してください：

# セミナー概要
- セミナーのテーマと目的を簡潔に要約

# 施術テクニック
- セミナーで紹介された施術テクニックを手順付きで記載
- 各テクニックの名称、目的、対象部位を明記

# 施術手順
- 実際の施術の流れをステップバイステップで記載
- 各ステップで注意すべきポイントを含める
- 患者/クライアントへの声かけ例があれば記載

# 重要ポイント・コツ
- 講師が強調していた重要なポイント
- 施術の効果を高めるコツやテクニック
- よくある間違いと対処法

# 適応症例・禁忌
- この施術が有効な症状や状態
- 施術を避けるべき禁忌事項

# 補足情報
- セミナーで言及された参考情報
- 追加で学ぶべきトピック

マークダウン形式で出力してください。箇条書きと番号付きリストを適切に使い分けてください。
実践的で現場で即座に参照できる形式にしてください。`

    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 8192,
        system: systemPrompt,
        messages: [{
          role: 'user',
          content: `以下のセミナーの文字起こしテキストから、施術マニュアルを作成してください。\n\n---\n\n${transcript}`,
        }],
      }),
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      const message = errData.error?.message || 'マニュアル生成に失敗しました'
      return NextResponse.json({ error: message }, { status: res.status })
    }

    const data = await res.json()
    const manual = data.content?.[0]?.text || ''

    if (!manual) {
      return NextResponse.json({ error: 'マニュアル生成結果が空でした' }, { status: 500 })
    }

    return NextResponse.json({ manual })
  } catch (e: any) {
    console.error('Generate error:', e)
    return NextResponse.json({ error: e.message || 'マニュアル生成に失敗しました' }, { status: 500 })
  }
}
