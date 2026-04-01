'use client'

import type { SeminarEntry } from './storage'

export async function exportToPptx(entry: SeminarEntry): Promise<void> {
  const PptxGenJS = (await import('pptxgenjs')).default
  const pptx = new PptxGenJS()
  pptx.layout = 'LAYOUT_16x9'
  pptx.author = 'セミナーマニュアル'
  pptx.title = entry.title || 'セミナーマニュアル'

  // Color theme
  const PRIMARY = '2563EB'
  const DARK = '1E293B'
  const GRAY = '64748B'
  const LIGHT_BG = 'F8FAFC'

  // Slide 1: Title
  const titleSlide = pptx.addSlide()
  titleSlide.background = { color: PRIMARY }
  titleSlide.addText(entry.title || 'セミナーマニュアル', {
    x: 0.8, y: 1.5, w: 8.4, h: 1.5,
    fontSize: 32, color: 'FFFFFF', bold: true,
    fontFace: 'Meiryo',
  })
  titleSlide.addText(entry.field, {
    x: 0.8, y: 3.2, w: 8.4, h: 0.6,
    fontSize: 18, color: 'BBDEFB',
    fontFace: 'Meiryo',
  })
  titleSlide.addText(new Date(entry.createdAt).toLocaleDateString('ja-JP'), {
    x: 0.8, y: 4.0, w: 8.4, h: 0.5,
    fontSize: 14, color: 'BBDEFB',
    fontFace: 'Meiryo',
  })

  // Parse manual into sections
  const sections = parseManualSections(entry.manual)

  for (const section of sections) {
    // Section title slide
    const sectionSlide = pptx.addSlide()
    sectionSlide.background = { color: LIGHT_BG }

    sectionSlide.addShape(pptx.ShapeType.rect, {
      x: 0, y: 0, w: 10, h: 0.8,
      fill: { color: PRIMARY },
    })

    sectionSlide.addText(section.title, {
      x: 0.5, y: 0.1, w: 9, h: 0.6,
      fontSize: 20, color: 'FFFFFF', bold: true,
      fontFace: 'Meiryo',
    })

    // Content
    let yPos = 1.2
    for (const item of section.items) {
      if (yPos > 6.5) {
        // New slide for overflow
        const contSlide = pptx.addSlide()
        contSlide.background = { color: LIGHT_BG }
        contSlide.addShape(pptx.ShapeType.rect, {
          x: 0, y: 0, w: 10, h: 0.8,
          fill: { color: PRIMARY },
        })
        contSlide.addText(`${section.title}（続き）`, {
          x: 0.5, y: 0.1, w: 9, h: 0.6,
          fontSize: 20, color: 'FFFFFF', bold: true,
          fontFace: 'Meiryo',
        })
        yPos = 1.2
      }

      if (item.type === 'heading') {
        sectionSlide.addText(item.text, {
          x: 0.5, y: yPos, w: 9, h: 0.5,
          fontSize: 16, color: DARK, bold: true,
          fontFace: 'Meiryo',
        })
        yPos += 0.6
      } else if (item.type === 'bullet') {
        sectionSlide.addText(item.text, {
          x: 0.8, y: yPos, w: 8.4, h: 0.4,
          fontSize: 13, color: DARK,
          fontFace: 'Meiryo',
          bullet: { type: 'bullet' },
        })
        yPos += 0.45
      } else if (item.type === 'numbered') {
        sectionSlide.addText(item.text, {
          x: 0.8, y: yPos, w: 8.4, h: 0.4,
          fontSize: 13, color: DARK,
          fontFace: 'Meiryo',
          bullet: { type: 'number' },
        })
        yPos += 0.45
      } else {
        sectionSlide.addText(item.text, {
          x: 0.5, y: yPos, w: 9, h: 0.4,
          fontSize: 13, color: GRAY,
          fontFace: 'Meiryo',
        })
        yPos += 0.45
      }
    }
  }

  // Keyframe slides
  if (entry.keyframes.length > 0) {
    const kfTitleSlide = pptx.addSlide()
    kfTitleSlide.background = { color: PRIMARY }
    kfTitleSlide.addText('キーフレーム画像', {
      x: 0.8, y: 2.0, w: 8.4, h: 1.5,
      fontSize: 28, color: 'FFFFFF', bold: true,
      fontFace: 'Meiryo',
      align: 'center',
    })

    for (const kf of entry.keyframes) {
      const kfSlide = pptx.addSlide()
      kfSlide.background = { color: LIGHT_BG }

      try {
        kfSlide.addImage({
          data: kf.imageDataUrl,
          x: 0.5, y: 0.3, w: 9, h: 5.06,
        })
      } catch {}

      const timeStr = formatTimeForSlide(kf.time)
      kfSlide.addText(`${timeStr}${kf.description ? ' - ' + kf.description : ''}`, {
        x: 0.5, y: 5.5, w: 9, h: 0.5,
        fontSize: 12, color: GRAY,
        fontFace: 'Meiryo',
      })
    }
  }

  await pptx.writeFile({ fileName: `${entry.title || 'seminar-manual'}.pptx` })
}

interface ManualSection {
  title: string
  items: { type: 'heading' | 'bullet' | 'numbered' | 'text'; text: string }[]
}

function parseManualSections(manual: string): ManualSection[] {
  const lines = manual.split('\n')
  const sections: ManualSection[] = []
  let current: ManualSection | null = null

  for (const line of lines) {
    if (line.startsWith('# ')) {
      current = { title: line.slice(2).trim(), items: [] }
      sections.push(current)
    } else if (line.startsWith('## ')) {
      if (!current) {
        current = { title: line.slice(3).trim(), items: [] }
        sections.push(current)
      } else {
        current.items.push({ type: 'heading', text: line.slice(3).trim() })
      }
    } else if (line.startsWith('### ')) {
      if (!current) {
        current = { title: line.slice(4).trim(), items: [] }
        sections.push(current)
      } else {
        current.items.push({ type: 'heading', text: line.slice(4).trim() })
      }
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      if (current) {
        current.items.push({ type: 'bullet', text: line.slice(2).replace(/\*\*/g, '').trim() })
      }
    } else if (/^\d+\.\s/.test(line)) {
      if (current) {
        current.items.push({ type: 'numbered', text: line.replace(/^\d+\.\s/, '').replace(/\*\*/g, '').trim() })
      }
    } else if (line.trim()) {
      if (current) {
        current.items.push({ type: 'text', text: line.replace(/\*\*/g, '').trim() })
      }
    }
  }

  if (sections.length === 0 && manual.trim()) {
    sections.push({
      title: 'マニュアル内容',
      items: manual.split('\n').filter(l => l.trim()).map(l => ({ type: 'text' as const, text: l.replace(/\*\*/g, '').trim() })),
    })
  }

  return sections
}

function formatTimeForSlide(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  return `${m}:${s.toString().padStart(2, '0')}`
}
