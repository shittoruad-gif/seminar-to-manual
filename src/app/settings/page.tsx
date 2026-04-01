'use client'

import { useState, useEffect } from 'react'

export default function SettingsPage() {
  const [openaiKey, setOpenaiKey] = useState('')
  const [geminiKey, setGeminiKey] = useState('')
  const [anthropicKey, setAnthropicKey] = useState('')
  const [engine, setEngine] = useState('whisper')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setOpenaiKey(localStorage.getItem('apikey_openai') || '')
    setGeminiKey(localStorage.getItem('apikey_gemini') || '')
    setAnthropicKey(localStorage.getItem('apikey_anthropic') || '')
    setEngine(localStorage.getItem('transcribe_engine') || 'whisper')
  }, [])

  const handleSave = () => {
    localStorage.setItem('apikey_openai', openaiKey)
    localStorage.setItem('apikey_gemini', geminiKey)
    localStorage.setItem('apikey_anthropic', anthropicKey)
    localStorage.setItem('transcribe_engine', engine)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <h1 className="text-2xl font-bold text-gray-800">API設定</h1>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
        {/* 文字起こしエンジン選択 */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            文字起こしエンジン
          </label>
          <div className="flex gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="engine"
                value="whisper"
                checked={engine === 'whisper'}
                onChange={e => setEngine(e.target.value)}
                className="text-blue-600"
              />
              <span className="text-sm">OpenAI Whisper</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="engine"
                value="gemini"
                checked={engine === 'gemini'}
                onChange={e => setEngine(e.target.value)}
                className="text-blue-600"
              />
              <span className="text-sm">Gemini 2.0 Flash</span>
            </label>
          </div>
        </div>

        {/* OpenAI API Key */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            OpenAI APIキー
            {engine === 'whisper' && <span className="text-red-500 ml-1">*必須</span>}
          </label>
          <input
            type="password"
            value={openaiKey}
            onChange={e => setOpenaiKey(e.target.value)}
            placeholder="sk-..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <p className="mt-1 text-xs text-gray-500">
            Whisperによる音声文字起こしに使用します
          </p>
        </div>

        {/* Gemini API Key */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Gemini APIキー
            {engine === 'gemini' && <span className="text-red-500 ml-1">*必須</span>}
          </label>
          <input
            type="password"
            value={geminiKey}
            onChange={e => setGeminiKey(e.target.value)}
            placeholder="AIza..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <p className="mt-1 text-xs text-gray-500">
            Geminiによる動画文字起こしに使用します
          </p>
        </div>

        {/* Anthropic API Key */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Anthropic APIキー <span className="text-red-500">*必須</span>
          </label>
          <input
            type="password"
            value={anthropicKey}
            onChange={e => setAnthropicKey(e.target.value)}
            placeholder="sk-ant-..."
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          <p className="mt-1 text-xs text-gray-500">
            Claude AIによる施術マニュアル生成に使用します
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleSave}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            保存
          </button>
          {saved && (
            <span className="text-sm text-green-600 font-medium">
              保存しました
            </span>
          )}
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-800">
        <p className="font-medium mb-1">APIキーについて</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>APIキーはブラウザのローカルストレージに保存され、サーバーには保存されません</li>
          <li>APIキーはリクエスト時にのみサーバーに送信され、処理後は破棄されます</li>
          <li>
            <a href="https://platform.openai.com/api-keys" target="_blank" className="underline">OpenAI APIキー取得</a> |{' '}
            <a href="https://aistudio.google.com/apikey" target="_blank" className="underline">Gemini APIキー取得</a> |{' '}
            <a href="https://console.anthropic.com/" target="_blank" className="underline">Anthropic APIキー取得</a>
          </li>
        </ul>
      </div>
    </div>
  )
}
