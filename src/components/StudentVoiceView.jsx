import React, { useEffect, useRef, useState } from 'react'
import { speakText, useSpeechRecognition } from '../useSpeech.js'
import { useAudioRecorder } from '../useAudioRecorder.js'
import { flushQueuedResponses, pendingCount, queueResponse } from '../offlineQueue.js'

export function StudentVoiceView({ token, onLeave, api }) {
  const [checkpoint, setCheckpoint] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(true)
  const refresh = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    let inFlight = false
    async function load() {
      if (inFlight || controller.signal.aborted) return
      inFlight = true
      try {
        const next = await api.currentCheckpoint(token, controller.signal)
        if (!controller.signal.aborted) {
          setCheckpoint(next)
          setMessage('')
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          if (error.status === 404 || error.status === 401) setCheckpoint(null)
          setMessage(error.message)
        }
      } finally {
        inFlight = false
        if (!controller.signal.aborted) setBusy(false)
      }
    }

    refresh.current = load
    load()
    const timer = window.setInterval(load, 5000)
    window.addEventListener('focus', load)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      window.removeEventListener('focus', load)
    }
  }, [api, token])

  if (busy) return <div className="student-page-wrap"><p role="status">Loading classroom checkpoint…</p></div>
  if (!checkpoint) {
    return (
      <div className="student-page-wrap">
        <main className="student-main-card">
          <h2>Waiting for a checkpoint</h2>
          <p role="status">{message}</p>
          <button type="button" className="btn-primary" onClick={() => refresh.current?.()}>Check Again</button>
          <button type="button" className="btn-secondary" onClick={onLeave}>Leave Student View</button>
        </main>
      </div>
    )
  }
  return <CheckpointAnswer key={checkpoint.id} checkpoint={checkpoint} token={token} onLeave={onLeave} api={api} />
}

function CheckpointAnswer({ checkpoint, token, onLeave, api }) {
  const [language, setLanguage] = useState(checkpoint.language || 'en-IN')
  const [transcript, setTranscript] = useState('')
  const [inputMethod, setInputMethod] = useState('typed')
  const submitted = useRef(null)
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [lastResponse, setLastResponse] = useState(null)

  // Teach-back loop state
  const [teachbackContent, setTeachbackContent] = useState(null)
  const [teachbackTranscript, setTeachbackTranscript] = useState('')
  const [teachbackSending, setTeachbackSending] = useState(false)
  const [teachbackResolution, setTeachbackResolution] = useState(null)

  const recorder = useAudioRecorder()
  const speech = useSpeechRecognition()
  const tbSpeech = useSpeechRecognition()

  // Auto flush offline queue
  useEffect(() => {
    const handleOnline = async () => {
      const result = await flushQueuedResponses((item) => api.submitStudentResponse(token, item), checkpoint.student_id)
      if (result.synced) {
        setMessage(`Sent ${result.synced} saved response${result.synced === 1 ? '' : 's'} once back online.`)
      }
    }
    window.addEventListener('online', handleOnline)
    if (navigator.onLine) handleOnline()
    return () => window.removeEventListener('online', handleOnline)
  }, [api, token, checkpoint.student_id])

  async function handleTranscribe(blob) {
    setSending(true)
    setMessage('Transcribing audio securely on backend...')
    try {
      const result = await api.transcribe(token, blob, language)
      setTranscript(result.transcript)
      setInputMethod('speech')
      if (result.fallback_used) {
        setMessage('Konkani speech recognition uses Hindi backend support. Please review and edit your words carefully.')
      } else {
        setMessage('Transcript ready! You can edit any word before submitting.')
      }
    } catch (err) {
      setMessage(`${err.message} You can also type or use browser dictation below.`)
    } finally {
      setSending(false)
    }
  }

  function handleRecordToggle() {
    if (recorder.recording) {
      recorder.stop(handleTranscribe)
      return
    }
    recorder.start((kind) => {
      const errors = {
        secure: 'Microphone requires HTTPS or localhost. You can type your answer below.',
        permission: 'Microphone permission denied. You can type your answer below.',
        microphone: 'No microphone found on device. You can type your answer below.',
        unsupported: 'Audio recording not supported in this browser. You can type or use browser dictation.',
      }
      setMessage(errors[kind] || 'Could not start microphone.')
    })
  }

  function handleWebSpeech() {
    if (speech.listening) {
      speech.stop()
      return
    }
    speech.start({
      lang: language === 'kok-IN' ? 'hi-IN' : language,
      onResult: ({ transcript: next }) => {
        setTranscript(next)
        setInputMethod('speech')
        setMessage('Fast speech recognition captured. Please review and edit it before sending.')
      },
      onError: (err) => {
        setMessage(`Browser speech recognition unavailable (${err}). You can type your answer.`)
      },
    })
  }

  async function handleSubmitResponse() {
    if (!checkpoint || !transcript.trim()) {
      setMessage('Please speak or type your explanation first.')
      return
    }
    if (submitted.current?.inFlight) return
    const payload = {
      checkpoint_id: checkpoint.id,
      transcript: transcript.trim(),
      language,
      input_method: inputMethod,
    }
    const signature = JSON.stringify(payload)
    const id = submitted.current?.signature === signature ? submitted.current.id : globalThis.crypto?.randomUUID?.()
    submitted.current = { signature, id, inFlight: true }
    payload.submission_id = id
    setSending(true)
    setMessage('')
    try {
      if (!navigator.onLine) throw new Error('offline')
      const res = await api.submitStudentResponse(token, payload)
      setLastResponse(res)

      // Check if assessment triggers Teach-Back loop
      const level = res.assessment?.understanding_level
      if (level === 'partial' || level === 'needs_support') {
        // Fetch teach-back content for this checkpoint's question
        try {
          const tb = await api.queryTeachback(checkpoint.question, res.assessment?.misconception)
          setTeachbackContent(tb)
          setMessage('Your teacher received your response! Let’s explore this concept together with a quick teach-back.')
        } catch {
          setMessage('Response received. Thank you for explaining your thinking!')
        }
      } else {
        setMessage('Your teacher received your response.')
      }
    } catch (err) {
      if (navigator.onLine) {
        setMessage(err.message || 'Could not submit. Please retry.')
        return
      }
      queueResponse({ ...payload, studentId: checkpoint.student_id })
      setMessage(`Offline: Your response is safely saved on this device and will submit automatically when reconnected. (${pendingCount(checkpoint.student_id)} pending)`)
    } finally {
      submitted.current.inFlight = false
      setSending(false)
    }
  }

  // Teach-back voice input
  function handleTeachBackVoice() {
    if (tbSpeech.listening) {
      tbSpeech.stop()
      return
    }
    tbSpeech.start({
      lang: language === 'kok-IN' ? 'hi-IN' : language,
      onResult: ({ transcript: t }) => {
        setTeachbackTranscript(t)
      },
      onError: (err) => {
        setMessage(`Mic error: ${err}. You can type your teach-back explanation.`)
      },
    })
  }

  async function handleSubmitTeachBack() {
    if (!lastResponse?.id || !teachbackTranscript.trim()) {
      setMessage('Please speak or type your teach-back explanation.')
      return
    }
    setTeachbackSending(true)
    try {
      const res = await api.submitTeachback(token, lastResponse.id, {
        transcript: teachbackTranscript.trim(),
        language,
        input_method: 'teachback',
      })
      setTeachbackResolution(res.resolution_status)
      setMessage('Teach-back explanation submitted! Notice your resolution status below.')
    } catch (err) {
      setMessage(err.message || 'Could not submit teach-back response.')
    } finally {
      setTeachbackSending(false)
    }
  }

  return (
    <div className="student-page-wrap">
      {/* Student Screen Header (Reference Screen 5) */}
      <header className="student-topbar">
        <div className="search-box" style={{ width: '220px' }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input type="text" placeholder="Search..." aria-label="Search" />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button type="button" className="btn-secondary" style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px' }} onClick={onLeave}>
            Back to Teacher Dashboard
          </button>
          <button type="button" className="icon-btn" aria-label="Notifications">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
          </button>
          <div className="user-avatar" style={{ background: '#8B5CF6', width: '34px', height: '34px', fontSize: '12px' }}>
            S
          </div>
        </div>
      </header>

      {/* Main Student Card (Screen 5) */}
      <main className="student-main-card">
        {/* Topic Badge Row */}
        <div className="topic-badge-row">
          <span className="topic-pill">{checkpoint.classroom_name || 'Science'}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Language:</span>
            <select
              className="form-select"
              style={{ minHeight: '32px', padding: '2px 8px', fontSize: '12px', width: 'auto' }}
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="en-IN">English</option>
              <option value="hi-IN">हिंदी</option>
              <option value="mr-IN">मराठी</option>
              <option value="kok-IN">कोंकणी</option>
            </select>
          </div>
        </div>

        {/* Large Question Box with TTS Button */}
        <div>
          <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Question
          </span>
          <div className="student-question-box">
            <div className="sqb-text">{checkpoint.question}</div>
            <button
              type="button"
              className="sqb-speaker-btn"
              onClick={() => speakText(checkpoint.question, language)}
              aria-label="Read question aloud"
              title="Hear question read aloud"
            >
              🔊
            </button>
          </div>
        </div>

        {language === 'kok-IN' && (
          <div style={{ background: '#FAF5FF', border: '1px solid #E9D5FF', borderRadius: '8px', padding: '10px 14px', fontSize: '12px', color: '#6B21A8' }}>
            कोंकणी भास: Konkani speech transcription falls back to Hindi support. Your transcript is editable—please check every word.
          </div>
        )}

        {/* Big Voice Trigger Button (Primary path) */}
        <button
          type="button"
          className={`big-voice-trigger ${recorder.recording || speech.listening ? 'recording' : ''}`}
          onClick={recorder.recording ? handleRecordToggle : handleWebSpeech}
          disabled={sending}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
            <line x1="12" x2="12" y1="19" y2="22"></line>
          </svg>
          <span>
            {recorder.recording ? 'Listening... Tap to finish' : speech.listening ? 'Listening... Tap to finish' : 'Tap to Explain in Voice'}
          </span>
        </button>

        {/* Voice Info Banner (Screen 5) */}
        <div className="voice-hint-banner">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
          <span>Review your transcript before sending. You can edit it or type an answer if dictation is unavailable.</span>
        </div>

        {/* Your Response Textarea */}
        <div className="form-group">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label className="form-label" htmlFor="student-transcript">
              Your Response
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: '30px', padding: '2px 8px', fontSize: '11px' }}
                onClick={handleRecordToggle}
                title="Use optional server transcription"
              >
                {recorder.recording ? 'Stop recording' : 'Server transcription'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: '30px', padding: '2px 8px', fontSize: '11px' }}
                onClick={() => setTranscript('')}
              >
                Clear
              </button>
            </div>
          </div>
          <textarea
            id="student-transcript"
            className="form-textarea"
            rows="5"
            placeholder="Type or speak your explanation here... Your teacher wants to hear your thinking."
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            maxLength={1000}
          />
          <div className="char-counter">{transcript.length}/1000</div>
        </div>

        {message && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#F1F5F9', color: '#334155', fontSize: '13px' }}>
            {message}
          </div>
        )}

        {/* Submit Response Button (Screen 5) */}
        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%', minHeight: '48px', fontSize: '15px' }}
          disabled={sending || recorder.recording || speech.listening || !transcript.trim()}
          onClick={handleSubmitResponse}
        >
          {sending ? 'Submitting...' : 'Submit Response 🚀'}
        </button>

        {/* Teach-Back Loop Section (Requirement 4) */}
        {teachbackContent && (
          <section className="teachback-card" aria-label="Teach-back learning loop">
            <div className="teachback-header">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <span>Let’s Learn Together: {teachbackContent.topic}</span>
            </div>

            <div className="teachback-explanation">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: '#B45309', textTransform: 'uppercase' }}>
                  Key Concept Explanation (Fixed Template)
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: '28px', padding: '2px 8px', fontSize: '11px', borderColor: '#FCD34D', color: '#92400E' }}
                  onClick={() => speakText(teachbackContent.explanation, language)}
                >
                  🔊 Read Aloud
                </button>
              </div>
              <p style={{ margin: 0 }}>{teachbackContent.explanation}</p>
            </div>

            <div style={{ background: '#FFFFFF', border: '1px solid #FCD34D', borderRadius: '8px', padding: '14px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: '#92400E', textTransform: 'uppercase' }}>
                New Situation Question
              </span>
              <p style={{ fontSize: '14px', fontWeight: '600', color: '#78350F', marginTop: '4px' }}>
                {teachbackContent.scenario_question}
              </p>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="teachback-input" style={{ color: '#92400E' }}>
                Your Second Explanation
              </label>
              <textarea
                id="teachback-input"
                className="form-textarea"
                rows="3"
                placeholder="Explain the new scenario in your own words..."
                value={teachbackTranscript}
                onChange={(e) => setTeachbackTranscript(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="btn-secondary"
                style={{ flex: 1, borderColor: '#FCD34D' }}
                onClick={handleTeachBackVoice}
              >
                {tbSpeech.listening ? '■ Stop Recording' : '◉ Speak 2nd Explanation'}
              </button>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                disabled={teachbackSending || tbSpeech.listening || !teachbackTranscript.trim()}
                onClick={handleSubmitTeachBack}
              >
                {teachbackSending ? 'Checking...' : 'Submit Teach-Back'}
              </button>
            </div>

            {teachbackResolution && (
              <div style={{ padding: '10px', borderRadius: '8px', background: teachbackResolution === 'resolved' ? 'var(--soft-green)' : '#FEF3C7', color: teachbackResolution === 'resolved' ? '#2E7D32' : '#92400E', fontSize: '13px', fontWeight: '600', textAlign: 'center' }}>
                Status: {teachbackResolution === 'resolved' ? '✅ Conceptual gap resolved!' : teachbackResolution === 'partly_resolved' ? '🟡 Partly resolved - good progress!' : 'ℹ️ Still needs support - your teacher is informed.'}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  )
}
