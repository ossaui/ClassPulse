import React, { useState } from 'react'
import { speakText, useSpeechRecognition } from '../useSpeech.js'

export function AskClassPulseDrawer({ isOpen, onClose, onAsk, classes = [] }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [asking, setAsking] = useState(false)
  const [selectedClassId, setSelectedClassId] = useState('')

  const speech = useSpeechRecognition()

  if (!isOpen) return null

  const quickQueries = [
    'Who needs help with fractions?',
    'What was the biggest misconception?',
    'How did Class 8 A do today?',
    'Read the three biggest misconceptions',
  ]

  async function executeAsk(q = question) {
    if (!q.trim()) return
    setAsking(true)
    setAnswer('')
    try {
      const res = await onAsk(q.trim(), selectedClassId || undefined)
      const text = res?.answer || 'No response returned.'
      setAnswer(text)
      speakText(text, 'en-IN')
    } catch (err) {
      setAnswer(err.message || 'Could not reach assistant.')
    } finally {
      setAsking(false)
    }
  }

  function handleVoiceAsk() {
    if (speech.listening) {
      speech.stop()
      return
    }
    speech.start({
      lang: 'en-IN',
      silenceTimeout: 15,
      onResult: ({ transcript, isFinal }) => {
        setQuestion(transcript)
        if (isFinal) {
          executeAsk(transcript)
        }
      },
      onError: (err) => {
        setAnswer(`Microphone unavailable (${err}). You can type your question above.`)
      },
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '560px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px', color: 'var(--primary-green)' }}>◉</span>
            <h2 style={{ fontSize: '18px', fontWeight: '800' }}>Ask ClassPulse</h2>
          </div>
          <button type="button" onClick={onClose} style={{ fontSize: '20px', color: 'var(--text-muted)' }} aria-label="Close">
            ✕
          </button>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '-8px' }}>
          Ask questions in voice or text. Answers are based strictly on read-only classroom signals.
        </p>

        {classes.length > 0 && (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Scope:</span>
            <select
              className="form-select"
              style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px', width: 'auto' }}
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
            >
              <option value="">All my classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            className="form-input"
            placeholder={speech.listening ? 'Listening to your speech...' : 'e.g. Who needs help with fractions?'}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && executeAsk()}
          />
          <button
            type="button"
            className={`icon-btn ${speech.listening ? 'vcb-mic-circle recording' : ''}`}
            style={{ width: '44px', height: '44px', flexShrink: 0, borderRadius: 'var(--radius-md)' }}
            onClick={handleVoiceAsk}
            title={speech.listening ? 'Listening... Tap to submit' : 'Speak your question'}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" x2="12" y1="19" y2="22"></line>
            </svg>
          </button>
          <button
            type="submit"
            className="btn-primary"
            style={{ minHeight: '44px' }}
            disabled={asking || !question.trim()}
            onClick={() => executeAsk()}
          >
            {asking ? '...' : 'Ask'}
          </button>
        </div>

        {/* Quick Queries */}
        <div>
          <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            QUICK VOICE QUERIES
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
            {quickQueries.map((qq) => (
              <button
                key={qq}
                type="button"
                className="tag-pill"
                onClick={() => {
                  setQuestion(qq)
                  executeAsk(qq)
                }}
              >
                {qq}
              </button>
            ))}
          </div>
        </div>

        {/* Answer Box */}
        {answer && (
          <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--primary-green)', textTransform: 'uppercase' }}>
                CLASSPULSE ANSWER
              </span>
              <button
                type="button"
                className="btn-secondary"
                style={{ minHeight: '28px', padding: '2px 8px', fontSize: '11px' }}
                onClick={() => speakText(answer, 'en-IN')}
                title="Speak answer aloud"
              >
                🔊 Listen
              </button>
            </div>
            <p style={{ fontSize: '14px', color: 'var(--text-primary)', lineHeight: '1.5' }}>
              {answer}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
