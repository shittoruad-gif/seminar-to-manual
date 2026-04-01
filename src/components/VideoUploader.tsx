'use client'

import { useCallback, useRef, useState } from 'react'

const ACCEPTED = '.mp4,.mov,.webm,.mp3,.wav,.m4a,.ogg'
const MAX_SIZE = 500 * 1024 * 1024 // 500MB

interface Props {
  onUpload: (file: File) => void
  file: File | null
}

export default function VideoUploader({ onUpload, file }: Props) {
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFile = useCallback((f: File) => {
    if (f.size > MAX_SIZE) {
      alert('ファイルサイズが500MBを超えています')
      return
    }
    onUpload(f)
  }, [onUpload])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [handleFile])

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) handleFile(f)
  }, [handleFile])

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div
      onDragOver={e => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      className={`
        border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors
        ${dragOver ? 'border-blue-400 bg-blue-50' : file ? 'border-green-300 bg-green-50' : 'border-gray-300 hover:border-gray-400 bg-white'}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        onChange={handleChange}
        className="hidden"
      />
      {file ? (
        <div className="space-y-2">
          <div className="text-4xl">
            {file.type.startsWith('video/') ? '🎬' : '🎵'}
          </div>
          <p className="text-lg font-medium text-gray-800">{file.name}</p>
          <p className="text-sm text-gray-500">{formatSize(file.size)}</p>
          <p className="text-xs text-gray-400">クリックして別のファイルを選択</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="text-5xl text-gray-300">
            📹
          </div>
          <p className="text-lg text-gray-600">
            動画・音声ファイルをドラッグ&ドロップ
          </p>
          <p className="text-sm text-gray-400">
            またはクリックしてファイルを選択
          </p>
          <p className="text-xs text-gray-400">
            対応形式: MP4, MOV, WebM, MP3, WAV, M4A（最大500MB）
          </p>
        </div>
      )}
    </div>
  )
}
