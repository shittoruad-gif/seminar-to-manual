'use client'

import { useState } from 'react'

interface Props {
  transcript: string
  onEdit: (text: string) => void
}

export default function TranscriptView({ transcript, onEdit }: Props) {
  const [editing, setEditing] = useState(false)
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(transcript)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-800">文字起こし結果</h3>
        <div className="flex gap-2">
          <button
            onClick={handleCopy}
            className="text-xs px-3 py-1 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            {copied ? 'コピーしました' : 'コピー'}
          </button>
          <button
            onClick={() => setEditing(!editing)}
            className="text-xs px-3 py-1 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
          >
            {editing ? '完了' : '編集'}
          </button>
        </div>
      </div>
      {editing ? (
        <textarea
          value={transcript}
          onChange={e => onEdit(e.target.value)}
          className="w-full h-64 px-3 py-2 border border-gray-300 rounded-lg text-sm leading-relaxed focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-y"
        />
      ) : (
        <div className="max-h-64 overflow-y-auto text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
          {transcript}
        </div>
      )}
      <p className="text-xs text-gray-400">
        {transcript.length.toLocaleString()}文字 | 文字起こし内容を編集してからマニュアルを生成できます
      </p>
    </div>
  )
}
