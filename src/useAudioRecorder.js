import { useCallback, useEffect, useRef, useState } from 'react'

export function useAudioRecorder() {
  const [recording, setRecording] = useState(false)
  const [supported] = useState(() => Boolean(navigator.mediaDevices?.getUserMedia && window.MediaRecorder))
  const recorder = useRef(null)
  const stream = useRef(null)
  const chunks = useRef([])

  const stopTracks = () => stream.current?.getTracks().forEach((track) => track.stop())
  useEffect(() => () => { if (recorder.current?.state === 'recording') recorder.current.stop(); stopTracks() }, [])
  const start = useCallback(async (onError) => {
    if (!window.isSecureContext) return onError?.('secure')
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return onError?.('unsupported')
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
      const options = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 24000 } : undefined
      const next = new MediaRecorder(stream.current, options)
      chunks.current = []
      next.ondataavailable = (event) => event.data.size && chunks.current.push(event.data)
      next.onstop = () => { setRecording(false); stopTracks() }
      recorder.current = next
      next.start(1000)
      setRecording(true)
    } catch (error) { onError?.(error?.name === 'NotAllowedError' ? 'permission' : 'microphone') }
  }, [])
  const stop = useCallback((onAudio) => {
    const active = recorder.current
    if (!active || active.state === 'inactive') return
    active.onstop = () => {
      const blob = new Blob(chunks.current, { type: active.mimeType || 'audio/webm' })
      setRecording(false); stopTracks(); if (blob.size) onAudio?.(blob)
    }
    active.stop()
  }, [])
  return { recording, supported, start, stop }
}
