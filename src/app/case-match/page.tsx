'use client'

import { useState, useEffect } from 'react'
import { getAllSeminars, type SeminarEntry } from '@/lib/storage'

export default function CaseMatchPage() {
  const [seminars, setSeminars] = useState<SeminarEntry[]>([])
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('女性')
  const [mainComplaint, setMainComplaint] = useState('')
  const [details, setDetails] = useState('')
  const [result, setResult] = useState('')
  const [report, setReport] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingReport, setLoadingReport] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'match' | 'report'>('match')

  useEffect(() => { getAllSeminars().then(setSeminars) }, [])

  const apiKey = () => localStorage.getItem('apikey_anthropic') || ''

  const handleMatch = async () => {
    if (!mainComplaint) { setError('主訴を入力してください'); return }
    if (seminars.length === 0) { setError('セミナーが登録されていません'); return }
    if (!apiKey()) { setError('Anthropic APIキーを設定してください'); return }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/case-match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-anthropic-key': apiKey() },
        body: JSON.stringify({
          patient: { age, gender, mainComplaint, details },
          seminars: seminars.map(s => ({ id: s.id, title: s.title, field: s.field, manual: s.manual })),
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setResult(data.result)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const handleReport = async () => {
    if (!apiKey()) { setError('Anthropic APIキーを設定してください'); return }
    setLoadingReport(true)
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-anthropic-key': apiKey() },
        body: JSON.stringify({
          patient: { age, gender, mainComplaint, details },
          technique: result.slice(0, 500),
          field: seminars[0]?.field || '施術',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setReport(data.report)
      setTab('report')
    } catch (e: any) { setError(e.message) }
    finally { setLoadingReport(false) }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">患者症例マッチング</h1>
      <p className="text-sm text-gray-500">患者情報を入力すると、セミナーで学んだテクニックから最適な施術プランを提案します</p>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-medium text-gray-700">患者情報</h2>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1">年齢</label>
            <input type="text" value={age} onChange={e => setAge(e.target.value)} placeholder="50"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">性別</label>
            <select value={gender} onChange={e => setGender(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option>男性</option><option>女性</option>
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">主訴</label>
          <input type="text" value={mainComplaint} onChange={e => setMainComplaint(e.target.value)}
            placeholder="例: 右肩の挙上制限、腰痛" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">詳細（任意）</label>
          <textarea value={details} onChange={e => setDetails(e.target.value)} rows={2}
            placeholder="例: 3ヶ月前から、デスクワーク中心、過去に椎間板ヘルニアの既往"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <button onClick={handleMatch} disabled={loading}
            className="flex-1 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
            {loading ? '分析中...' : '最適なテクニックを検索'}
          </button>
        </div>
      </div>

      {(result || report) && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="flex border-b">
            <button onClick={() => setTab('match')}
              className={`flex-1 py-2.5 text-sm font-medium ${tab === 'match' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-500'}`}>
              施術プラン
            </button>
            <button onClick={() => setTab('report')}
              className={`flex-1 py-2.5 text-sm font-medium ${tab === 'report' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-500'}`}>
              施術レポート
            </button>
          </div>
          <div className="p-6">
            {tab === 'match' && (
              <div className="space-y-3">
                <div className="markdown-content text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{result}</div>
                {result && (
                  <button onClick={handleReport} disabled={loadingReport}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
                    {loadingReport ? '生成中...' : 'SOAP施術レポートを生成'}
                  </button>
                )}
              </div>
            )}
            {tab === 'report' && (
              report ? (
                <div className="space-y-3">
                  <div className="markdown-content text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{report}</div>
                  <button onClick={() => navigator.clipboard.writeText(report)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
                    コピー
                  </button>
                </div>
              ) : (
                <p className="text-sm text-gray-400 text-center py-8">施術プランから「SOAP施術レポートを生成」をクリック</p>
              )
            )}
          </div>
        </div>
      )}
    </div>
  )
}
