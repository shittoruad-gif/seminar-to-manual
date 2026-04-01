'use client'

import { useState, useRef, useEffect } from 'react'
import { saveVoiceMemo, getVoiceMemos, deleteVoiceMemo, type VoiceMemo as VoiceMemoType } from '@/lib/storage'

interface Props {
  seminarId: string
}

export default function VoiceMemo({ seminarId }: Props) {
  const [memos, setMemos] = useState<VoiceMemoType[]>([])
  const [recording, setRecording] = useState(false)
  const [note, setNote] = useState('')
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])

  useEffect(() => { loadMemos() }, [seminarId])

  const loadMemos = async () => {
    const m = await getVoiceMemos(seminarId)
    setMemos(m)
  }

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorder.current = new MediaRecorder(stream)
      chunks.current = []
      mediaRecorder.current.ondataavailable = (e) => chunks.current.push(e.data)
      mediaRecorder.current.onstop = async () => {
        const blob = new Blob(chunks.current, { type: 'audio/webm' })
        const reader = new FileReader()
        reader.onload = async () => {
          const memo: VoiceMemoType = {
            id: crypto.randomUUID(),
            seminarId,
            audioDataUrl: reader.result as string,
            note,
            createdAt: new Date().toISOString(),
          }
          await saveVoiceMemo(memo)
          setNote('')
          await loadMemos()
        }
        reader.readAsDataURL(blob)
        stream.getTracks().forEach(t => t.stop())
      }
      mediaRecorder.current.start()
      setRecording(true)
    } catch {
      alert('マイクへのアクセスが許可されていません')
    }
  }

  const stopRecording = () => {
    mediaRecorder.current?.stop()
    setRecording(false)
  }

  const handleDelete = async (id: string) => {
    await deleteVoiceMemo(id)
    await loadMemos()
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
      <h3 className="text-sm font-medium text-gray-700">音声メモ（{memos.length}件）</h3>

      <div className="flex gap-2">
        <input type="text" value={note} onChange={e => setNote(e.target.value)}
          placeholder="メモ（任意）" className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
        {recording ? (
          <button onClick={stopRecording}
            className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium animate-pulse">
            ■ 停止
          </button>
        ) : (
          <button onClick={startRecording}
            className="px-4 py-2 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600">
            ● 録音
          </button>
        )}
      </div>

      {memos.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto">
          {memos.map(m => (
            <div key={m.id} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
              <audio src={m.audioDataUrl} controls className="h-8 flex-1" style={{ maxWidth: '60%' }} />
              <span className="text-xs text-gray-500 flex-1 truncate">{m.note || new Date(m.createdAt).toLocaleString('ja-JP')}</span>
              <button onClick={() => handleDelete(m.id)} className="text-xs text-gray-400 hover:text-red-500">×</button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
