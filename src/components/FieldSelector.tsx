'use client'

import { useState } from 'react'

const FIELDS = [
  '整体・カイロプラクティック',
  '鍼灸・指圧',
  'マッサージ・リラクゼーション',
  '美容・エステ',
  '理学療法・リハビリ',
  'スポーツトレーナー',
  'その他',
]

interface Props {
  value: string
  onChange: (v: string) => void
}

export default function FieldSelector({ value, onChange }: Props) {
  const [custom, setCustom] = useState('')
  const isCustom = !FIELDS.slice(0, -1).includes(value)

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h3 className="text-sm font-medium text-gray-700 mb-3">施術分野を選択</h3>
      <div className="flex flex-wrap gap-2">
        {FIELDS.map(f => {
          const selected = f === 'その他' ? isCustom : value === f
          return (
            <button
              key={f}
              onClick={() => {
                if (f === 'その他') {
                  onChange(custom || 'その他')
                } else {
                  onChange(f)
                }
              }}
              className={`px-4 py-2 rounded-full text-sm transition-colors ${
                selected
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {f}
            </button>
          )
        })}
      </div>
      {isCustom && (
        <input
          type="text"
          value={isCustom ? value : custom}
          onChange={e => { setCustom(e.target.value); onChange(e.target.value) }}
          placeholder="分野を入力してください"
          className="mt-3 w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      )}
    </div>
  )
}
