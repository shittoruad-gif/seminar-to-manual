'use client'

import { useRef, useEffect, forwardRef, useImperativeHandle } from 'react'

interface Props {
  file: File | null
  className?: string
}

export interface VideoPlayerHandle {
  seekTo: (time: number) => void
}

const VideoPlayer = forwardRef<VideoPlayerHandle, Props>(({ file, className }, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const urlRef = useRef<string>('')

  useImperativeHandle(ref, () => ({
    seekTo: (time: number) => {
      if (videoRef.current) {
        videoRef.current.currentTime = time
        videoRef.current.play().catch(() => {})
      }
    },
  }))

  useEffect(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current)
    }
    if (file && file.type.startsWith('video/')) {
      urlRef.current = URL.createObjectURL(file)
    } else {
      urlRef.current = ''
    }
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    }
  }, [file])

  if (!file || !file.type.startsWith('video/')) return null

  return (
    <div className={`bg-black rounded-xl overflow-hidden ${className || ''}`}>
      <video
        ref={videoRef}
        src={urlRef.current}
        controls
        className="w-full max-h-80 mx-auto"
      />
    </div>
  )
})

VideoPlayer.displayName = 'VideoPlayer'
export default VideoPlayer
