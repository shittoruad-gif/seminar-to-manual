'use client'

import { useState, useEffect } from 'react'
import { getAllSeminars, type SeminarEntry } from '@/lib/storage'

interface ChecklistData {
  title: string
  sections: { name: string; items: { text: string; important: boolean }[] }[]
}

export default function ChecklistPage() {
  const [seminars, setSeminars] = useState<SeminarEntry[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [checklist, setChecklist] = useState<ChecklistData | null>(null)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { getAllSeminars().then(setSeminars) }, [])

  const generateChecklist = async () => {
    const seminar = seminars.find(s => s.id === selectedId)
    if (!seminar) return
    const apiKey = localStorage.getItem('apikey_anthropic') || ''
    if (!apiKey) { setError('Anthropic APIキーを設定してください'); return }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/checklist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-anthropic-key': apiKey },
        body: JSON.stringify({ manual: seminar.manual, field: seminar.field }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setChecklist(data.checklist)
      setChecked({})
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const toggle = (key: string) => setChecked(prev => ({ ...prev, [key]: !prev[key] }))

  const totalItems = checklist?.sections.reduce((sum, s) => sum + s.items.length, 0) || 0
  const checkedCount = Object.values(checked).filter(Boolean).length

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">施術チェックリスト</h1>

      {!checklist ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <p className="text-sm text-gray-600">セミナーを選んで施術チェックリストを生成</p>
          <select value={selectedId} onChange={e => setSelectedId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">セミナーを選択</option>
            {seminars.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
          </select>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={generateChecklist} disabled={!selectedId || loading}
            className="w-full py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50">
            {loading ? '生成中...' : 'チェックリストを生成'}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="font-bold text-gray-800">{checklist.title}</h2>
              <span className="text-sm text-gray-500">{checkedCount}/{totalItems}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-500 h-2 rounded-full transition-all"
                style={{ width: `${totalItems ? (checkedCount / totalItems) * 100 : 0}%` }} />
            </div>
          </div>

          {checklist.sections.map((section, si) => (
            <div key={si} className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="font-medium text-gray-700 mb-3 text-sm">{section.name}</h3>
              <div className="space-y-2">
                {section.items.map((item, ii) => {
                  const key = `${si}-${ii}`
                  return (
                    <label key={key} className={`flex items-start gap-3 p-2 rounded-lg cursor-pointer transition-colors
                      ${checked[key] ? 'bg-green-50' : 'hover:bg-gray-50'}
                      ${item.important ? 'border-l-4 border-red-400 pl-3' : ''}`}>
                      <input type="checkbox" checked={!!checked[key]} onChange={() => toggle(key)}
                        className="mt-0.5 w-4 h-4 text-green-600 rounded" />
                      <span className={`text-sm ${checked[key] ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                        {item.important && <span className="text-red-500 font-medium">⚠ </span>}
                        {item.text}
                      </span>
                    </label>
                  )
                })}
              </div>
            </div>
          ))}

          <button onClick={() => { setChecklist(null); setSelectedId('') }}
            className="w-full py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
            別のチェックリストを生成
          </button>
        </div>
      )}
    </div>
  )
}
