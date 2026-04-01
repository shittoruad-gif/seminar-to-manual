// Client-side keyframe extraction using video element + canvas

export interface ExtractedFrame {
  time: number
  imageDataUrl: string
}

export async function extractKeyframes(
  file: File,
  intervalSeconds: number = 30,
  maxFrames: number = 20
): Promise<ExtractedFrame[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video')
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')!
    const frames: ExtractedFrame[] = []

    video.preload = 'auto'
    video.muted = true

    const url = URL.createObjectURL(file)
    video.src = url

    video.onloadedmetadata = () => {
      canvas.width = Math.min(video.videoWidth, 640)
      canvas.height = Math.round(canvas.width * (video.videoHeight / video.videoWidth))

      const duration = video.duration
      const times: number[] = []

      for (let t = 0; t < duration; t += intervalSeconds) {
        times.push(t)
        if (times.length >= maxFrames) break
      }

      let idx = 0

      const captureNext = () => {
        if (idx >= times.length) {
          URL.revokeObjectURL(url)
          video.remove()
          resolve(frames)
          return
        }
        video.currentTime = times[idx]
      }

      video.onseeked = () => {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        frames.push({
          time: times[idx],
          imageDataUrl: canvas.toDataURL('image/jpeg', 0.7),
        })
        idx++
        captureNext()
      }

      video.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('動画の読み込みに失敗しました'))
      }

      captureNext()
    }

    video.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('動画ファイルを読み込めません'))
    }
  })
}

export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }
  return `${m}:${s.toString().padStart(2, '0')}`
}
