'use client'

import { useState, useEffect } from 'react'
import { getAllSeminars, getPracticeRecords, savePracticeRecord, saveReminder, getReminders, deleteReminder, type SeminarEntry, type PracticeRecord, type Reminder } from '@/lib/storage'

export default function PracticePage() {
  const [seminars, setSeminars] = useState<SeminarEntry[]>([])
  const [records, setRecords] = useState<PracticeRecord[]>([])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [tab, setTab] = useState<'log' | 'reminders'>('log')

  // New record form
  const [selSeminar, setSelSeminar] = useState('')
  const [technique, setTechnique] = useState('')
  const [confidence, setConfidence] = useState(3)
  const [notes, setNotes] = useState('')

  // New reminder form
  const [reminderSeminar, setReminderSeminar] = useState('')
  const [reminderMsg, setReminderMsg] = useState('')
  const [reminderDays, setReminderDays] = useState('3')

  useEffect(() => {
    getAllSeminars().then(setSeminars)
    getPracticeRecords().then(setRecords)
    getReminders().then(setReminders)
  }, [])

  const handleSaveRecord = async () => {
    if (!selSeminar || !technique) return
    const record: PracticeRecord = {
      id: crypto.randomUUID(),
      seminarId: selSeminar,
      technique,
      confidence,
      notes,
      date: new Date().toISOString(),
    }
    await savePracticeRecord(record)
    setRecords(await getPracticeRecords())
    setTechnique('')
    setNotes('')
    setConfidence(3)
  }

  const handleSaveReminder = async () => {
    if (!reminderSeminar) return
    const seminar = seminars.find(s => s.id === reminderSeminar)
    const due = new Date()
    due.setDate(due.getDate() + parseInt(reminderDays))
    const reminder: Reminder = {
      id: crypto.randomUUID(),
      seminarId: reminderSeminar,
      seminarTitle: seminar?.title || '',
      message: reminderMsg || `${seminar?.title}の復習`,
      dueDate: due.toISOString(),
      completed: false,
    }
    await saveReminder(reminder)
    setReminders(await getReminders())
    setReminderMsg('')
  }

  const handleDeleteReminder = async (id: string) => {
    await deleteReminder(id)
    setReminders(await getReminders())
  }

  const handleToggleReminder = async (r: Reminder) => {
    await saveReminder({ ...r, completed: !r.completed })
    setReminders(await getReminders())
  }

  const confidenceLabels = ['', '不安', 'やや不安', '普通', '自信あり', '完璧']
  const confidenceColors = ['', 'text-red-500', 'text-orange-500', 'text-yellow-600', 'text-blue-500', 'text-green-500']

  const getSeminarTitle = (id: string) => seminars.find(s => s.id === id)?.title || '不明'

  const isOverdue = (date: string) => new Date(date) < new Date()

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">練習記録 & リマインダー</h1>

      <div className="flex border-b border-gray-200">
        <button onClick={() => setTab('log')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'log' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500'}`}>
          練習記録（{records.length}）
        </button>
        <button onClick={() => setTab('reminders')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 ${tab === 'reminders' ? 'border-blue-600 text-blue-700' : 'border-transparent text-gray-500'}`}>
          リマインダー（{reminders.filter(r => !r.completed).length}）
        </button>
      </div>

      {tab === 'log' && (
        <div className="space-y-4">
          {/* New record form */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-sm font-medium text-gray-700">練習を記録</h3>
            <select value={selSeminar} onChange={e => setSelSeminar(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option value="">セミナーを選択</option>
              {seminars.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
            <input type="text" value={technique} onChange={e => setTechnique(e.target.value)}
              placeholder="テクニック名" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            <div>
              <label className="block text-xs text-gray-500 mb-1">自信度: {confidenceLabels[confidence]}</label>
              <input type="range" min={1} max={5} value={confidence} onChange={e => setConfidence(+e.target.value)}
                className="w-full" />
            </div>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2}
              placeholder="メモ（気づき、改善点など）" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            <button onClick={handleSaveRecord} disabled={!selSeminar || !technique}
              className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              記録する
            </button>
          </div>

          {/* Records list */}
          {records.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-8">まだ記録がありません</p>
          ) : (
            <div className="space-y-2">
              {records.map(r => (
                <div key={r.id} className="bg-white rounded-lg border border-gray-200 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-sm text-gray-800">{r.technique}</span>
                      <span className="text-xs text-gray-400 ml-2">{getSeminarTitle(r.seminarId)}</span>
                    </div>
                    <span className={`text-xs font-medium ${confidenceColors[r.confidence]}`}>
                      {'★'.repeat(r.confidence)}{'☆'.repeat(5 - r.confidence)}
                    </span>
                  </div>
                  {r.notes && <p className="text-xs text-gray-500 mt-1">{r.notes}</p>}
                  <p className="text-xs text-gray-400 mt-1">{new Date(r.date).toLocaleDateString('ja-JP')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'reminders' && (
        <div className="space-y-4">
          {/* New reminder form */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h3 className="text-sm font-medium text-gray-700">復習リマインダーを設定</h3>
            <select value={reminderSeminar} onChange={e => setReminderSeminar(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
              <option value="">セミナーを選択</option>
              {seminars.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
            </select>
            <div className="flex gap-2">
              <select value={reminderDays} onChange={e => setReminderDays(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="1">1日後</option>
                <option value="3">3日後</option>
                <option value="7">1週間後</option>
                <option value="14">2週間後</option>
                <option value="30">1ヶ月後</option>
              </select>
              <input type="text" value={reminderMsg} onChange={e => setReminderMsg(e.target.value)}
                placeholder="メモ（任意）" className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <button onClick={handleSaveReminder} disabled={!reminderSeminar}
              className="w-full py-2 bg-orange-500 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              リマインダーを設定
            </button>
          </div>

          {/* Reminders list */}
          {reminders.length === 0 ? (
            <p className="text-center text-sm text-gray-400 py-8">リマインダーはありません</p>
          ) : (
            <div className="space-y-2">
              {reminders.map(r => (
                <div key={r.id} className={`bg-white rounded-lg border p-3 flex items-center gap-3
                  ${r.completed ? 'border-gray-200 opacity-60' : isOverdue(r.dueDate) ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                  <input type="checkbox" checked={r.completed} onChange={() => handleToggleReminder(r)}
                    className="w-4 h-4 text-green-600 rounded" />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm ${r.completed ? 'line-through text-gray-400' : 'text-gray-800'}`}>{r.message}</p>
                    <p className="text-xs text-gray-400">{r.seminarTitle} | {new Date(r.dueDate).toLocaleDateString('ja-JP')}</p>
                  </div>
                  {isOverdue(r.dueDate) && !r.completed && (
                    <span className="text-xs text-red-500 font-medium">期限超過</span>
                  )}
                  <button onClick={() => handleDeleteReminder(r.id)} className="text-xs text-gray-400 hover:text-red-500">削除</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
