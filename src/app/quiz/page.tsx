'use client'

import { useState, useEffect } from 'react'
import { getAllSeminars, type SeminarEntry } from '@/lib/storage'

interface Question {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export default function QuizPage() {
  const [seminars, setSeminars] = useState<SeminarEntry[]>([])
  const [selectedId, setSelectedId] = useState('')
  const [questions, setQuestions] = useState<Question[]>([])
  const [current, setCurrent] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { getAllSeminars().then(setSeminars) }, [])

  const generateQuiz = async () => {
    const seminar = seminars.find(s => s.id === selectedId)
    if (!seminar) return
    const apiKey = localStorage.getItem('apikey_anthropic') || ''
    if (!apiKey) { setError('Anthropic APIキーを設定してください'); return }

    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-anthropic-key': apiKey },
        body: JSON.stringify({ manual: seminar.manual, field: seminar.field, count: 5 }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      setQuestions(data.questions)
      setCurrent(0)
      setScore(0)
      setSelected(null)
      setFinished(false)
    } catch (e: any) { setError(e.message) }
    finally { setLoading(false) }
  }

  const handleAnswer = (idx: number) => {
    if (selected !== null) return
    setSelected(idx)
    if (idx === questions[current].correctIndex) setScore(s => s + 1)
  }

  const handleNext = () => {
    if (current + 1 >= questions.length) {
      setFinished(true)
    } else {
      setCurrent(c => c + 1)
      setSelected(null)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">復習クイズ</h1>

      {questions.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <p className="text-sm text-gray-600">セミナーを選んでクイズを生成します</p>
          <select
            value={selectedId}
            onChange={e => setSelectedId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            <option value="">セミナーを選択</option>
            {seminars.map(s => (
              <option key={s.id} value={s.id}>{s.title}（{s.field}）</option>
            ))}
          </select>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            onClick={generateQuiz}
            disabled={!selectedId || loading}
            className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'クイズ生成中...' : 'クイズを生成（5問）'}
          </button>
        </div>
      ) : finished ? (
        <div className="bg-white rounded-xl border border-gray-200 p-6 text-center space-y-4">
          <div className="text-5xl">{score >= 4 ? '🎉' : score >= 3 ? '👍' : '📚'}</div>
          <h2 className="text-xl font-bold">{score} / {questions.length} 正解</h2>
          <p className="text-gray-600">
            {score >= 4 ? 'すばらしい！内容をよく理解しています。' :
             score >= 3 ? '良い結果です。もう少しで完璧です。' :
             '復習が必要です。マニュアルを見直しましょう。'}
          </p>
          <div className="flex justify-center gap-3">
            <button onClick={() => { setQuestions([]); setSelectedId('') }} className="px-4 py-2 border border-gray-300 rounded-lg text-sm">
              別のセミナー
            </button>
            <button onClick={generateQuiz} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
              もう一度
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <div className="flex items-center justify-between text-sm text-gray-500">
            <span>問題 {current + 1} / {questions.length}</span>
            <span>スコア: {score}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5">
            <div className="bg-blue-600 h-1.5 rounded-full transition-all" style={{ width: `${((current + 1) / questions.length) * 100}%` }} />
          </div>
          <h3 className="text-lg font-medium text-gray-800">{questions[current].question}</h3>
          <div className="space-y-2">
            {questions[current].options.map((opt, i) => {
              let cls = 'border border-gray-200 hover:border-blue-300'
              if (selected !== null) {
                if (i === questions[current].correctIndex) cls = 'border-2 border-green-500 bg-green-50'
                else if (i === selected) cls = 'border-2 border-red-500 bg-red-50'
              }
              return (
                <button key={i} onClick={() => handleAnswer(i)}
                  className={`w-full text-left px-4 py-3 rounded-lg text-sm transition-colors ${cls}`}>
                  {opt}
                </button>
              )
            })}
          </div>
          {selected !== null && (
            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <p className="font-medium text-gray-700 mb-1">
                {selected === questions[current].correctIndex ? '✅ 正解！' : '❌ 不正解'}
              </p>
              <p className="text-gray-600">{questions[current].explanation}</p>
            </div>
          )}
          {selected !== null && (
            <button onClick={handleNext} className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium">
              {current + 1 >= questions.length ? '結果を見る' : '次の問題'}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
