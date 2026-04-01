'use client'

import { useState } from 'react'
import type { SeminarEntry } from '@/lib/storage'

interface Props {
  seminars: SeminarEntry[]
}

export default function SymptomSearch({ seminars }: Props) {
  const [symptom, setSymptom] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSearch = async () => {
    if (!symptom.trim()) return
    if (seminars.length === 0) { setError('セミナーが登録されていません'); return }
    const apiKey = localStorage.getItem('apikey_anthropic') || ''
    if (!apiKey) { setError('Anthropic APIキーを設定してください'); return }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/symptom-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-anthropic-key': apiKey },
        body: JSON.stringify({
          symptom,
          seminars: seminars.map(s => ({ id: s.id, title: s.title, field: s.field, manual: s.manual })),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data.result)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
      <h3 className="text-sm font-medium text-gray-700">症状からテクニックを検索</h3>
      <div className="flex gap-2">
        <input type="text" value={symptom} onChange={e => setSymptom(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          placeholder="例: 腰痛、肩こり、膝の痛み" className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
        <button onClick={handleSearch} disabled={loading || !symptom.trim()}
          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
          {loading ? '検索中...' : 'AI検索'}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {result && (
        <div className="bg-green-50 rounded-lg p-4 text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
          {result}
        </div>
      )}
    </div>
  )
}
