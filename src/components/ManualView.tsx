'use client'

import { useState } from 'react'

interface Props {
  manual: string
}

export default function ManualView({ manual }: Props) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(manual)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  // Simple markdown-like rendering
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n')
    const html: string[] = []
    let inList = false

    for (const line of lines) {
      if (line.startsWith('### ')) {
        if (inList) { html.push('</ul>'); inList = false }
        html.push(`<h3>${escapeHtml(line.slice(4))}</h3>`)
      } else if (line.startsWith('## ')) {
        if (inList) { html.push('</ul>'); inList = false }
        html.push(`<h2>${escapeHtml(line.slice(3))}</h2>`)
      } else if (line.startsWith('# ')) {
        if (inList) { html.push('</ul>'); inList = false }
        html.push(`<h1>${escapeHtml(line.slice(2))}</h1>`)
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        if (!inList) { html.push('<ul>'); inList = true }
        html.push(`<li>${formatInline(line.slice(2))}</li>`)
      } else if (/^\d+\.\s/.test(line)) {
        if (!inList) { html.push('<ol>'); inList = true }
        html.push(`<li>${formatInline(line.replace(/^\d+\.\s/, ''))}</li>`)
      } else if (line.trim() === '') {
        if (inList) { html.push('</ul>'); inList = false }
        html.push('<br/>')
      } else {
        if (inList) { html.push('</ul>'); inList = false }
        html.push(`<p>${formatInline(line)}</p>`)
      }
    }
    if (inList) html.push('</ul>')
    return html.join('\n')
  }

  const escapeHtml = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const formatInline = (s: string) => {
    let result = escapeHtml(s)
    result = result.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    result = result.replace(/\*(.+?)\*/g, '<em>$1</em>')
    return result
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-800">施術マニュアル</h3>
        <button
          onClick={handleCopy}
          className="text-xs px-3 py-1 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
        >
          {copied ? 'コピーしました' : 'テキストをコピー'}
        </button>
      </div>
      <div
        className="markdown-content text-sm text-gray-700 leading-relaxed"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(manual) }}
      />
    </div>
  )
}
