'use client'

import { useState } from 'react'
import type { SeminarEntry } from '@/lib/storage'

interface Props {
  entry: SeminarEntry
}

export default function ExportButtons({ entry }: Props) {
  const [exporting, setExporting] = useState<string | null>(null)

  const handlePdf = async () => {
    setExporting('pdf')
    try {
      const { exportToPdf } = await import('@/lib/exportPdf')
      await exportToPdf(entry)
    } catch (e: any) {
      alert(`PDF出力エラー: ${e.message}`)
    } finally {
      setExporting(null)
    }
  }

  const handlePptx = async () => {
    setExporting('pptx')
    try {
      const { exportToPptx } = await import('@/lib/exportPptx')
      await exportToPptx(entry)
    } catch (e: any) {
      alert(`スライド出力エラー: ${e.message}`)
    } finally {
      setExporting(null)
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(entry.manual)
    setExporting('copied')
    setTimeout(() => setExporting(null), 2000)
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        onClick={handlePdf}
        disabled={!!exporting}
        className="flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
      >
        {exporting === 'pdf' ? (
          <Spinner />
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        )}
        PDF出力
      </button>

      <button
        onClick={handlePptx}
        disabled={!!exporting}
        className="flex items-center gap-1.5 px-4 py-2 bg-orange-500 text-white rounded-lg text-sm font-medium hover:bg-orange-600 disabled:opacity-50 transition-colors"
      >
        {exporting === 'pptx' ? (
          <Spinner />
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        )}
        スライド出力
      </button>

      <button
        onClick={handleCopy}
        className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm hover:bg-gray-50 transition-colors"
      >
        {exporting === 'copied' ? '✓ コピー済み' : 'テキストコピー'}
      </button>
    </div>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  )
}
