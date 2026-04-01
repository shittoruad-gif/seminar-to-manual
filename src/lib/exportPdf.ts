'use client'

import type { SeminarEntry } from './storage'

export async function exportToPdf(entry: SeminarEntry): Promise<void> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  // Load Japanese font
  const fontUrl = 'https://cdn.jsdelivr.net/npm/@fontsource/noto-sans-jp@5.0.1/files/noto-sans-jp-japanese-400-normal.woff'
  try {
    const res = await fetch(fontUrl)
    const buf = await res.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...Array.from(new Uint8Array(buf))))
    doc.addFileToVFS('NotoSansJP-Regular.ttf', base64)
    doc.addFont('NotoSansJP-Regular.ttf', 'NotoSansJP', 'normal')
    doc.setFont('NotoSansJP')
  } catch {
    // Fallback: use default font (Japanese may not render)
    console.warn('Japanese font load failed, using default')
  }

  const pageWidth = doc.internal.pageSize.getWidth()
  const margin = 15
  const contentWidth = pageWidth - margin * 2
  let y = margin

  const addText = (text: string, size: number, bold: boolean = false) => {
    doc.setFontSize(size)
    const lines = doc.splitTextToSize(text, contentWidth)
    for (const line of lines) {
      if (y > 270) {
        doc.addPage()
        y = margin
      }
      doc.text(line, margin, y)
      y += size * 0.45
    }
  }

  const addImage = (dataUrl: string) => {
    if (y > 200) {
      doc.addPage()
      y = margin
    }
    try {
      const imgWidth = contentWidth * 0.8
      const imgHeight = imgWidth * 0.5625 // 16:9
      doc.addImage(dataUrl, 'JPEG', margin + (contentWidth - imgWidth) / 2, y, imgWidth, imgHeight)
      y += imgHeight + 5
    } catch {}
  }

  // Title
  addText(entry.title || 'セミナーマニュアル', 18, true)
  y += 3
  addText(`分野: ${entry.field}`, 10)
  addText(`作成日: ${new Date(entry.createdAt).toLocaleDateString('ja-JP')}`, 10)
  y += 8

  // Manual content
  const lines = entry.manual.split('\n')
  for (const line of lines) {
    if (line.startsWith('# ')) {
      y += 5
      addText(line.slice(2), 16, true)
      y += 2
    } else if (line.startsWith('## ')) {
      y += 4
      addText(line.slice(3), 14, true)
      y += 2
    } else if (line.startsWith('### ')) {
      y += 3
      addText(line.slice(4), 12, true)
      y += 1
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      addText(`  • ${line.slice(2)}`, 10)
    } else if (/^\d+\.\s/.test(line)) {
      addText(`  ${line}`, 10)
    } else if (line.trim()) {
      addText(line, 10)
    } else {
      y += 3
    }
  }

  // Add keyframes at the end
  if (entry.keyframes.length > 0) {
    doc.addPage()
    y = margin
    addText('キーフレーム画像', 16, true)
    y += 5

    for (const kf of entry.keyframes) {
      addImage(kf.imageDataUrl)
      if (kf.description) {
        addText(kf.description, 9)
      }
      y += 5
    }
  }

  doc.save(`${entry.title || 'seminar-manual'}.pdf`)
}
