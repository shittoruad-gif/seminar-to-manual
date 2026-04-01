'use client'

import { useState, useEffect } from 'react'
import { getAllSeminars, deleteSeminar, searchSeminars, type SeminarEntry } from '@/lib/storage'
import SymptomSearch from '@/components/SymptomSearch'

export default function LibraryPage() {
  const [seminars, setSeminars] = useState<SeminarEntry[]>([])
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<SeminarEntry | null>(null)
  const [loading, setLoading] = useState(true)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [compareResult, setCompareResult] = useState('')
  const [comparing, setComparing] = useState(false)

  useEffect(() => {
    loadSeminars()
  }, [])

  const loadSeminars = async () => {
    setLoading(true)
    // Try server first, fall back to IndexedDB
    try {
      const res = await fetch('/api/seminars')
      if (res.ok) {
        const data = await res.json()
        if (data.seminars && data.seminars.length > 0) {
          setSeminars(data.seminars)
          setLoading(false)
          return
        }
      }
    } catch {}
    const all = await getAllSeminars()
    setSeminars(all)
    setLoading(false)
  }

  const handleSearch = async () => {
    if (!query.trim()) {
      await loadSeminars()
      return
    }
    // Try server first
    try {
      const res = await fetch(`/api/seminars?q=${encodeURIComponent(query)}`)
      if (res.ok) {
        const data = await res.json()
        if (data.seminars) {
          setSeminars(data.seminars)
          return
        }
      }
    } catch {}
    const results = await searchSeminars(query)
    setSeminars(results)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('このセミナーデータを削除しますか？')) return
    await deleteSeminar(id)
    // Also delete from server
    try { await fetch(`/api/seminars/${id}`, { method: 'DELETE' }) } catch {}
    setSelected(null)
    await loadSeminars()
  }

  const handleExport = async (entry: SeminarEntry, format: 'pdf' | 'pptx') => {
    if (format === 'pdf') {
      const { exportToPdf } = await import('@/lib/exportPdf')
      await exportToPdf(entry)
    } else {
      const { exportToPptx } = await import('@/lib/exportPptx')
      await exportToPptx(entry)
    }
  }

  const toggleCompare = (id: string) => {
    setCompareIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : prev.length < 3 ? [...prev, id] : prev)
  }

  const handleCompare = async () => {
    const apiKey = localStorage.getItem('apikey_anthropic') || ''
    if (!apiKey) return
    setComparing(true)
    try {
      const selected = compareIds.map(id => seminars.find(s => s.id === id)!).filter(Boolean)
      const res = await fetch('/api/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-anthropic-key': apiKey },
        body: JSON.stringify({ seminars: selected.map(s => ({ title: s.title, field: s.field, manual: s.manual })) }),
      })
      const data = await res.json()
      if (res.ok) setCompareResult(data.result)
    } catch {}
    finally { setComparing(false) }
  }

  if (selected) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setSelected(null)}
          className="text-sm text-blue-600 hover:text-blue-800 flex items-center gap-1"
        >
          ← ライブラリに戻る
        </button>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-800">{selected.title}</h2>
              <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">{selected.field}</span>
                <span>{new Date(selected.createdAt).toLocaleDateString('ja-JP')}</span>
                <span>{selected.videoName}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleExport(selected, 'pdf')}
                className="text-xs px-3 py-1.5 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                PDF
              </button>
              <button
                onClick={() => handleExport(selected, 'pptx')}
                className="text-xs px-3 py-1.5 bg-orange-500 text-white rounded-md hover:bg-orange-600"
              >
                スライド
              </button>
            </div>
          </div>

          {/* Keyframes */}
          {selected.keyframes.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-medium text-gray-600 mb-2">キーフレーム</h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {selected.keyframes.map((kf, i) => (
                  <img
                    key={i}
                    src={kf.imageDataUrl}
                    alt={`${Math.floor(kf.time / 60)}:${Math.floor(kf.time % 60).toString().padStart(2, '0')}`}
                    className="w-full aspect-video object-cover rounded border"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Manual */}
          <div className="prose prose-sm max-w-none">
            <h3 className="text-sm font-medium text-gray-600 mb-2">施術マニュアル</h3>
            <div className="markdown-content text-sm text-gray-700 leading-relaxed whitespace-pre-wrap bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
              {selected.manual}
            </div>
          </div>

          {/* Transcript */}
          <details className="mt-4">
            <summary className="text-sm text-gray-500 cursor-pointer hover:text-gray-700">
              文字起こし全文を表示
            </summary>
            <div className="mt-2 text-sm text-gray-600 bg-gray-50 rounded-lg p-4 max-h-64 overflow-y-auto whitespace-pre-wrap">
              {selected.transcript}
            </div>
          </details>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">セミナーライブラリ</h1>
        <span className="text-sm text-gray-500">{seminars.length}件のセミナー</span>
      </div>

      {/* Search */}
      <div className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSearch()}
          placeholder="キーワードで検索（テクニック名、症状、部位など）"
          className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
        <button
          onClick={handleSearch}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          検索
        </button>
      </div>

      {/* AI Symptom Search */}
      {seminars.length > 0 && <SymptomSearch seminars={seminars} />}

      {/* Compare */}
      {compareIds.length >= 2 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center justify-between">
          <span className="text-sm text-blue-700">{compareIds.length}件選択中</span>
          <div className="flex gap-2">
            <button onClick={() => setCompareIds([])} className="text-xs px-3 py-1.5 border border-blue-300 text-blue-600 rounded-md">クリア</button>
            <button onClick={handleCompare} disabled={comparing}
              className="text-xs px-3 py-1.5 bg-blue-600 text-white rounded-md disabled:opacity-50">
              {comparing ? '比較中...' : 'テクニックを比較'}
            </button>
          </div>
        </div>
      )}
      {compareResult && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-medium text-gray-800 text-sm">テクニック比較結果</h3>
            <button onClick={() => setCompareResult('')} className="text-xs text-gray-400 hover:text-gray-600">閉じる</button>
          </div>
          <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">{compareResult}</div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-400">読み込み中...</div>
      ) : seminars.length === 0 ? (
        <div className="text-center py-12">
          <div className="text-4xl mb-3">📚</div>
          <p className="text-gray-500">まだセミナーが保存されていません</p>
          <p className="text-sm text-gray-400 mt-1">トップページで動画を処理すると自動的に保存されます</p>
          <a href="/" className="inline-block mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
            動画を処理する
          </a>
        </div>
      ) : (
        <div className="grid gap-3">
          {seminars.map(s => (
            <div
              key={s.id}
              className={`bg-white rounded-xl border p-4 hover:border-blue-300 transition-colors cursor-pointer ${compareIds.includes(s.id) ? 'border-blue-400 bg-blue-50/30' : 'border-gray-200'}`}
              onClick={() => setSelected(s)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2 flex-1 min-w-0">
                  <input type="checkbox" checked={compareIds.includes(s.id)}
                    onChange={e => { e.stopPropagation(); toggleCompare(s.id) }}
                    onClick={e => e.stopPropagation()}
                    className="mt-1 w-4 h-4 text-blue-600 rounded shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-medium text-gray-800 truncate">{s.title}</h3>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full text-xs">{s.field}</span>
                      <span className="text-xs text-gray-400">{new Date(s.createdAt).toLocaleDateString('ja-JP')}</span>
                      {s.keyframes?.length > 0 && <span className="text-xs text-gray-400">画像{s.keyframes.length}枚</span>}
                    </div>
                    {s.tags && (s.tags.techniques?.length > 0 || s.tags.symptoms?.length > 0) && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {s.tags.techniques?.slice(0, 3).map((t: string) => (
                          <span key={t} className="px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-[10px]">{t}</span>
                        ))}
                        {s.tags.symptoms?.slice(0, 3).map((t: string) => (
                          <span key={t} className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-[10px]">{t}</span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                      {s.manual.slice(0, 150)}...
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 ml-3">
                  <button
                    onClick={e => { e.stopPropagation(); handleExport(s, 'pdf') }}
                    className="text-xs px-2 py-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    PDF
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); handleDelete(s.id) }}
                    className="text-xs px-2 py-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"
                  >
                    削除
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
