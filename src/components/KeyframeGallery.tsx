'use client'

import { formatTime } from '@/lib/keyframes'
import type { KeyframeEntry } from '@/lib/storage'

interface Props {
  keyframes: KeyframeEntry[]
  onSeek?: (time: number) => void
}

export default function KeyframeGallery({ keyframes, onSeek }: Props) {
  if (keyframes.length === 0) return null

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <h3 className="text-sm font-medium text-gray-700 mb-3">
        キーフレーム画像（{keyframes.length}枚）
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {keyframes.map((kf, i) => (
          <div
            key={i}
            onClick={() => onSeek?.(kf.time)}
            className="group relative cursor-pointer rounded-lg overflow-hidden border border-gray-200 hover:border-blue-400 transition-colors"
          >
            <img
              src={kf.imageDataUrl}
              alt={`フレーム ${formatTime(kf.time)}`}
              className="w-full aspect-video object-cover"
            />
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-xs px-2 py-1 flex items-center gap-1">
              <span>▶</span>
              <span>{formatTime(kf.time)}</span>
            </div>
            {kf.description && (
              <div className="absolute inset-0 bg-black/70 text-white text-xs p-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-center">
                {kf.description}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
