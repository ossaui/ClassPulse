import { useCallback, useEffect, useRef, useState } from 'react'

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null
  return window.SpeechRecognition || window.webkitSpeechRecognition || null
}

export function useSpeechRecognition() {
  const [supported, setSupported] = useState(() => Boolean(getRecognitionConstructor()))
  const [listening, setListening] = useState(false)
  const recognitionRef = useRef(null)
  const silenceTimerRef = useRef(null)
  const accumulatedTranscriptRef = useRef('')

  useEffect(() => {
    setSupported(Boolean(getRecognitionConstructor()))
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      const recognition = recognitionRef.current
      if (recognition) {
        recognition.onend = null
        recognition.onresult = null
        recognition.onerror = null
        recognition.onstart = null
        recognition.abort()
      }
    }
  }, [])

  const resetSilenceTimer = useCallback((onSilence, seconds = 15) => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    silenceTimerRef.current = setTimeout(() => {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        onSilence?.()
      }
    }, seconds * 1000)
  }, [])

  const stop = useCallback(() => {
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        recognitionRef.current.abort()
      }
    }
    setListening(false)
  }, [])

  const start = useCallback(({ lang = 'en-IN', onResult, onError, onSilence, silenceTimeout = 20 }) => {
    const Recognition = getRecognitionConstructor()
    if (!Recognition) {
      setSupported(false)
      onError?.('unsupported')
      return false
    }

    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
    recognitionRef.current?.abort?.()

    const recognition = new Recognition()
    recognitionRef.current = recognition
    accumulatedTranscriptRef.current = ''

    recognition.lang = lang
    // Continuous = true allows ongoing classroom explanations without premature cutoffs
    recognition.continuous = true
    recognition.interimResults = true
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      setListening(true)
      // Generous silence threshold (resets whenever words are spoken)
      resetSilenceTimer(onSilence, silenceTimeout)
    }

    recognition.onresult = (event) => {
      // User is speaking, so reset the silence timer
      resetSilenceTimer(onSilence, silenceTimeout)

      let interim = ''
      let finalTotal = ''

      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i]
        const text = res[0]?.transcript || ''
        if (res.isFinal) {
          finalTotal += (finalTotal ? ' ' : '') + text.trim()
        } else {
          interim += (interim ? ' ' : '') + text.trim()
        }
      }

      accumulatedTranscriptRef.current = finalTotal

      const combined = (finalTotal + (interim ? ' ' + interim : '')).trim()
      if (combined) {
        onResult?.({
          transcript: combined,
          isFinal: false,
          confidence: event.results[event.resultIndex]?.[0]?.confidence || 0.9,
        })
      }
    }

    recognition.onerror = (event) => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      const err = event.error
      if (err === 'no-speech') {
        if (!accumulatedTranscriptRef.current) onError?.('no speech detected')
        return
      }
      const friendly =
        err === 'not-allowed' || err === 'service-not-allowed'
          ? 'permission'
          : err === 'audio-capture'
          ? 'microphone'
          : err === 'network' ? 'speech service network error' : err
      setListening(false)
      onError?.(friendly)
    }

    recognition.onend = () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current)
      setListening(false)
      // Send final accumulated transcript
      if (accumulatedTranscriptRef.current) {
        onResult?.({
          transcript: accumulatedTranscriptRef.current.trim(),
          isFinal: true,
          confidence: 0.95,
        })
      }
    }

    try {
      recognition.start()
      return true
    } catch {
      setListening(false)
      onError?.('error')
      return false
    }
  }, [resetSilenceTimer])

  return { supported, listening, start, stop }
}

export function speakText(text, lang = 'en-IN') {
  if (typeof window === 'undefined' || !window.speechSynthesis) return false
  window.speechSynthesis.cancel()
  const message = new SpeechSynthesisUtterance(text)
  message.lang = lang
  window.speechSynthesis.speak(message)
  return true
}
