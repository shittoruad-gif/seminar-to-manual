'use client'

import { useState, useEffect } from 'react'
import { getAllSeminars, saveSeminar, type SeminarEntry } from '@/lib/storage'

export default function SharePage() {
  const [seminars, setSeminars] = useState<SeminarEntry[]>([])
  const [copied, setCopied] = useState('')

  useEffect(() => { getAllSeminars().then(setSeminars) }, [])

  const generateShareLink = async (seminar: SeminarEntry) => {
    if (!seminar.shareId) {
      const shareId = crypto.randomUUID().slice(0, 8)
      seminar.shareId = shareId
      await saveSeminar(seminar)
      setSeminars(await getAllSeminars())
    }

    // Create a self-contained HTML blob URL
    const html = generateShareHTML(seminar)
    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)

    // Download as HTML file
    const a = document.createElement('a')
    a.href = url
    a.download = `${seminar.title || 'manual'}-share.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  const copyManualText = async (seminar: SeminarEntry) => {
    await navigator.clipboard.writeText(seminar.manual)
    setCopied(seminar.id)
    setTimeout(() => setCopied(''), 2000)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">院内共有</h1>
      <p className="text-sm text-gray-500">セミナーマニュアルをスタッフに共有するためのファイルを生成します</p>

      {seminars.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-400">セミナーが登録されていません</p>
          <a href="/" className="text-sm text-blue-600 hover:underline">動画を処理する</a>
        </div>
      ) : (
        <div className="space-y-3">
          {seminars.map(s => (
            <div key={s.id} className="bg-white rounded-xl border border-gray-200 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-medium text-gray-800">{s.title}</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{s.field} | {new Date(s.createdAt).toLocaleDateString('ja-JP')}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => copyManualText(s)}
                    className="text-xs px-3 py-1.5 border border-gray-300 rounded-md hover:bg-gray-50">
                    {copied === s.id ? '✓ コピー済み' : 'テキストコピー'}
                  </button>
                  <button onClick={() => generateShareLink(s)}
                    className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                    HTML共有ファイル
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
        <p className="font-medium mb-1">共有について</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>HTMLファイルはオフラインで閲覧可能です</li>
          <li>共有ファイルにはAPIキー等の個人情報は含まれません</li>
          <li>セミナーの著作権にご注意ください（院内利用に限定を推奨）</li>
        </ul>
      </div>
    </div>
  )
}

function generateShareHTML(seminar: SeminarEntry): string {
  const manualHtml = seminar.manual
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^# (.+)$/gm, '<h1 style="font-size:1.5em;font-weight:bold;margin:1em 0 .5em">$1</h1>')
    .replace(/^## (.+)$/gm, '<h2 style="font-size:1.25em;font-weight:bold;margin:.8em 0 .4em">$1</h2>')
    .replace(/^### (.+)$/gm, '<h3 style="font-size:1.1em;font-weight:bold;margin:.6em 0 .3em">$1</h3>')
    .replace(/^- (.+)$/gm, '<li style="margin-left:1.5em">$1</li>')
    .replace(/^\d+\.\s(.+)$/gm, '<li style="margin-left:1.5em;list-style-type:decimal">$1</li>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>')

  return `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${seminar.title} - 施術マニュアル</title>
<style>body{font-family:-apple-system,sans-serif;max-width:800px;margin:0 auto;padding:20px;color:#333;line-height:1.6}
h1{border-bottom:2px solid #2563eb;padding-bottom:.3em}
.meta{color:#666;font-size:.9em;margin-bottom:2em}
.keyframe{display:inline-block;width:200px;margin:8px;border-radius:8px;overflow:hidden;border:1px solid #ddd}
.keyframe img{width:100%;display:block}
@media print{body{font-size:12px}.keyframe{width:150px}}
@media(max-width:600px){.keyframe{width:45%}}</style></head><body>
<h1>${seminar.title}</h1>
<div class="meta">${seminar.field} | ${new Date(seminar.createdAt).toLocaleDateString('ja-JP')}</div>
${manualHtml}
${seminar.keyframes.length > 0 ? `<h2>キーフレーム</h2><div>${seminar.keyframes.map(kf =>
  `<div class="keyframe"><img src="${kf.imageDataUrl}" alt="frame"></div>`
).join('')}</div>` : ''}
<hr><p style="font-size:.8em;color:#999">施術マニュアル生成ツールで作成</p></body></html>`
}
