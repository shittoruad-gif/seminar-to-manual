'use client'

import { useState, useCallback, useRef } from 'react'
import VideoUploader from '@/components/VideoUploader'
import FieldSelector from '@/components/FieldSelector'
import TranscriptView from '@/components/TranscriptView'
import ManualView from '@/components/ManualView'
import AIChat from '@/components/AIChat'
import KeyframeGallery from '@/components/KeyframeGallery'
import VideoPlayer, { type VideoPlayerHandle } from '@/components/VideoPlayer'
import ExportButtons from '@/components/ExportButtons'
import VoiceMemo from '@/components/VoiceMemo'
import { extractKeyframes, type ExtractedFrame } from '@/lib/keyframes'
import { saveSeminar, type SeminarEntry, type KeyframeEntry } from '@/lib/storage'

type Step = 'upload' | 'transcribing' | 'transcript' | 'generating' | 'manual'

export default function Home() {
  const [step, setStep] = useState<Step>('upload')
  const [file, setFile] = useState<File | null>(null)
  const [transcript, setTranscript] = useState('')
  const [manual, setManual] = useState('')
  const [field, setField] = useState('整体・カイロプラクティック')
  const [error, setError] = useState('')
  const [title, setTitle] = useState('')
  const [keyframes, setKeyframes] = useState<ExtractedFrame[]>([])
  const [extractingFrames, setExtractingFrames] = useState(false)
  const [savedEntry, setSavedEntry] = useState<SeminarEntry | null>(null)
  const videoRef = useRef<VideoPlayerHandle>(null)

  const getApiKeys = () => {
    if (typeof window === 'undefined') return { openai: '', gemini: '', anthropic: '', engine: 'whisper' }
    return {
      openai: localStorage.getItem('apikey_openai') || '',
      gemini: localStorage.getItem('apikey_gemini') || '',
      anthropic: localStorage.getItem('apikey_anthropic') || '',
      engine: localStorage.getItem('transcribe_engine') || 'whisper',
    }
  }

  const handleUpload = useCallback(async (f: File) => {
    setFile(f)
    setError('')
    setTitle(f.name.replace(/\.[^.]+$/, ''))

    // Extract keyframes for video files
    if (f.type.startsWith('video/')) {
      setExtractingFrames(true)
      try {
        const frames = await extractKeyframes(f, 30, 20)
        setKeyframes(frames)
      } catch (e) {
        console.warn('Keyframe extraction failed:', e)
        setKeyframes([])
      } finally {
        setExtractingFrames(false)
      }
    }
  }, [])

  const handleTranscribe = async () => {
    if (!file) return
    const keys = getApiKeys()

    if (keys.engine === 'whisper' && !keys.openai) {
      setError('OpenAI APIキーが設定されていません。API設定ページで設定してください。')
      return
    }
    if (keys.engine === 'gemini' && !keys.gemini) {
      setError('Gemini APIキーが設定されていません。API設定ページで設定してください。')
      return
    }

    setStep('transcribing')
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('engine', keys.engine)

      const res = await fetch('/api/transcribe', {
        method: 'POST',
        headers: {
          'x-openai-key': keys.openai,
          'x-gemini-key': keys.gemini,
        },
        body: formData,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || '文字起こしに失敗しました')
      }

      const data = await res.json()
      setTranscript(data.transcript)
      setStep('transcript')
    } catch (e: any) {
      setError(e.message)
      setStep('upload')
    }
  }

  const handleGenerate = async () => {
    const keys = getApiKeys()
    if (!keys.anthropic) {
      setError('Anthropic APIキーが設定されていません。API設定ページで設定してください。')
      return
    }

    setStep('generating')
    setError('')

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-anthropic-key': keys.anthropic,
        },
        body: JSON.stringify({ transcript, field }),
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'マニュアル生成に失敗しました')
      }

      const data = await res.json()
      setManual(data.manual)
      setStep('manual')

      // Auto-tag
      let tags = { bodyParts: [], symptoms: [], techniques: [], difficulty: '中級' }
      try {
        const tagRes = await fetch('/api/auto-tag', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-anthropic-key': keys.anthropic },
          body: JSON.stringify({ manual: data.manual, field }),
        })
        if (tagRes.ok) {
          const tagData = await tagRes.json()
          tags = tagData.tags
        }
      } catch {}

      // Save to library
      const entry: SeminarEntry = {
        id: crypto.randomUUID(),
        title: title || file?.name || 'セミナー',
        field,
        transcript,
        manual: data.manual,
        timestamps: [],
        keyframes: keyframes.map(kf => ({
          time: kf.time,
          imageDataUrl: kf.imageDataUrl,
          description: '',
        })),
        tags,
        videoName: file?.name || '',
        videoSize: file?.size || 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
      await saveSeminar(entry)
      // Sync to server if logged in
      try {
        await fetch('/api/seminars', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry),
        })
      } catch {}
      setSavedEntry(entry)
    } catch (e: any) {
      setError(e.message)
      setStep('transcript')
    }
  }

  const handleReset = () => {
    setStep('upload')
    setFile(null)
    setTranscript('')
    setManual('')
    setError('')
    setTitle('')
    setKeyframes([])
    setSavedEntry(null)
  }

  const handleSeek = (time: number) => {
    videoRef.current?.seekTo(time)
  }

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm overflow-x-auto">
        {[
          { key: 'upload', label: '1. アップロード', short: '1. UP' },
          { key: 'transcript', label: '2. 文字起こし', short: '2. 文字起こし' },
          { key: 'manual', label: '3. マニュアル', short: '3. 生成' },
        ].map((s, i) => {
          const active =
            (s.key === 'upload' && ['upload', 'transcribing'].includes(step)) ||
            (s.key === 'transcript' && ['transcript', 'generating'].includes(step)) ||
            (s.key === 'manual' && step === 'manual')
          const done =
            (s.key === 'upload' && !['upload', 'transcribing'].includes(step)) ||
            (s.key === 'transcript' && step === 'manual')
          return (
            <div key={s.key} className="flex items-center gap-1 sm:gap-2">
              {i > 0 && <div className={`w-4 sm:w-8 h-px ${done || active ? 'bg-blue-400' : 'bg-gray-300'}`} />}
              <span className={`px-2 sm:px-3 py-1 rounded-full whitespace-nowrap ${
                active ? 'bg-blue-600 text-white' :
                done ? 'bg-blue-100 text-blue-700' :
                'bg-gray-200 text-gray-500'
              }`}>
                <span className="hidden sm:inline">{s.label}</span>
                <span className="sm:hidden">{s.short}</span>
              </span>
            </div>
          )
        })}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Step 1: Upload */}
      {(step === 'upload' || step === 'transcribing') && (
        <div className="space-y-4">
          <VideoUploader onUpload={handleUpload} file={file} />

          {file && (
            <>
              {/* Title input */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">セミナータイトル</label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="セミナーのタイトルを入力"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Keyframe extraction status */}
              {extractingFrames && (
                <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  キーフレームを抽出中...
                </div>
              )}

              {/* Keyframe preview */}
              {keyframes.length > 0 && (
                <KeyframeGallery
                  keyframes={keyframes.map(kf => ({ ...kf, description: '' }))}
                />
              )}

              <div className="flex justify-center">
                <button
                  onClick={handleTranscribe}
                  disabled={step === 'transcribing' || extractingFrames}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {step === 'transcribing' ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      文字起こし中...
                    </span>
                  ) : '文字起こしを開始'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Step 2: Transcript */}
      {(step === 'transcript' || step === 'generating') && (
        <div className="space-y-4">
          <VideoPlayer ref={videoRef} file={file} />

          {keyframes.length > 0 && (
            <KeyframeGallery
              keyframes={keyframes.map(kf => ({ ...kf, description: '' }))}
              onSeek={handleSeek}
            />
          )}

          <TranscriptView transcript={transcript} onEdit={setTranscript} />
          <FieldSelector value={field} onChange={setField} />

          <div className="flex justify-center gap-4">
            <button
              onClick={handleReset}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              最初からやり直す
            </button>
            <button
              onClick={handleGenerate}
              disabled={step === 'generating'}
              className="px-8 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {step === 'generating' ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  マニュアル生成中...
                </span>
              ) : '施術マニュアルを生成'}
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Manual */}
      {step === 'manual' && (
        <div className="space-y-4">
          {/* Video player with timestamp seek */}
          <VideoPlayer ref={videoRef} file={file} />

          {/* Export & actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {savedEntry && <ExportButtons entry={savedEntry} />}
            <div className="flex gap-2">
              <button
                onClick={handleReset}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-100 transition-colors"
              >
                新しい動画を処理
              </button>
              <button
                onClick={() => setStep('transcript')}
                className="px-4 py-2 border border-blue-300 text-blue-700 rounded-lg text-sm hover:bg-blue-50 transition-colors"
              >
                文字起こしに戻る
              </button>
            </div>
          </div>

          {/* Keyframes */}
          {keyframes.length > 0 && (
            <KeyframeGallery
              keyframes={keyframes.map(kf => ({ ...kf, description: '' }))}
              onSeek={handleSeek}
            />
          )}

          {/* Tags */}
          {savedEntry?.tags && (savedEntry.tags.bodyParts?.length > 0 || savedEntry.tags.symptoms?.length > 0 || savedEntry.tags.techniques?.length > 0) && (
            <div className="bg-white rounded-xl border border-gray-200 p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-2">自動タグ</h3>
              <div className="flex flex-wrap gap-1.5">
                {savedEntry.tags.bodyParts?.map((t: string) => (
                  <span key={t} className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">{t}</span>
                ))}
                {savedEntry.tags.symptoms?.map((t: string) => (
                  <span key={t} className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs">{t}</span>
                ))}
                {savedEntry.tags.techniques?.map((t: string) => (
                  <span key={t} className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs">{t}</span>
                ))}
                {savedEntry.tags.difficulty && (
                  <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded-full text-xs">{savedEntry.tags.difficulty}</span>
                )}
              </div>
            </div>
          )}

          {/* Manual content */}
          <ManualView manual={manual} />

          {/* Voice Memo */}
          {savedEntry && <VoiceMemo seminarId={savedEntry.id} />}

          {/* AI Chat */}
          <AIChat transcript={transcript} manual={manual} field={field} />

          {/* Saved confirmation & quick links */}
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
            <div className="flex items-center gap-2 mb-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              セミナーライブラリに自動保存しました
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="/library" className="px-3 py-1 bg-green-600 text-white rounded-md text-xs hover:bg-green-700">ライブラリ</a>
              <a href="/quiz" className="px-3 py-1 bg-blue-600 text-white rounded-md text-xs hover:bg-blue-700">復習クイズ</a>
              <a href="/checklist" className="px-3 py-1 bg-orange-500 text-white rounded-md text-xs hover:bg-orange-600">チェックリスト</a>
              <a href="/practice" className="px-3 py-1 bg-purple-600 text-white rounded-md text-xs hover:bg-purple-700">練習記録</a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
