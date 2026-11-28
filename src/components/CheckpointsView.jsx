import React, { useState } from 'react'
import { useSpeechRecognition } from '../useSpeech.js'

export function CheckpointsView({
  classes = [],
  selectedClassId,
  checkpoints = [],
  onCreateCheckpoint,
  onGenerateVoiceCheckpoint,
  onCloseCheckpoint,
  busy = false,
}) {
  const [classId, setClassId] = useState(selectedClassId || classes[0]?.id || '')
  const [topic, setTopic] = useState('Photosynthesis')
  const [question, setQuestion] = useState('Why do plants need sunlight for photosynthesis?')
  const [language, setLanguage] = useState('en-IN')
  const [concepts, setConcepts] = useState(['Sunlight', 'Chlorophyll', 'Carbon dioxide', 'Water', 'Glucose'])
  const [conceptInput, setConceptInput] = useState('')
  const [misconceptions, setMisconceptions] = useState(['Plants get food from soil', 'Sunlight is the food itself'])
  const [misconceptionInput, setMisconceptionInput] = useState('')
  const [voicePrompt, setVoicePrompt] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [publishing, setPublishing] = useState(false)

  const speech = useSpeechRecognition()

  function handleVoiceInput() {
    if (speech.listening) {
      speech.stop()
      return
    }
    setError('')
    speech.start({
      lang: language,
      silenceTimeout: 20,
      onResult: async ({ transcript, isFinal }) => {
        setVoicePrompt(transcript)
        if (isFinal) {
          try {
            if (classId && onGenerateVoiceCheckpoint) {
              const res = await onGenerateVoiceCheckpoint(classId, transcript, language)
              if (res?.question) {
                setQuestion(res.question)
                if (res.topic) setTopic(res.topic)
                if (res.topic === 'Light and Sound') {
                  setConcepts([res.objective])
                  setMisconceptions(['Sound travels faster than light'])
                } else if (res.question.toLowerCase().includes('fraction')) {
                  setConcepts(['Equal-sized parts', 'Common denominator', 'Unit fraction', 'Matching pieces'])
                  setMisconceptions(['Adds numerators and denominators separately (1/2 + 1/3 = 2/5)', 'Cannot compare different denominators'])
                }
                setNotice('Converted spoken prompt into student-friendly question! Review and publish below.')
              }
            }
          } catch (err) {
            setError(err.message || 'Could not process voice checkpoint.')
          }
        }
      },
      onError: (err) => {
        setError(`Microphone error: ${err}. Please type your question directly.`)
      },
    })
  }

  function handleAddConcept(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const val = conceptInput.trim().replace(',', '')
      if (val && !concepts.includes(val)) {
        setConcepts([...concepts, val])
        setConceptInput('')
      }
    }
  }

  function removeConcept(c) {
    setConcepts(concepts.filter((item) => item !== c))
  }

  function handleAddMisconception(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const val = misconceptionInput.trim().replace(',', '')
      if (val && !misconceptions.includes(val)) {
        setMisconceptions([...misconceptions, val])
        setMisconceptionInput('')
      }
    }
  }

  function removeMisconception(m) {
    setMisconceptions(misconceptions.filter((item) => item !== m))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!classId) {
      setError('Please select or create a classroom first.')
      return
    }
    if (!question.trim()) {
      setError('Please provide a question for the checkpoint.')
      return
    }
    setError('')
    setPublishing(true)
    try {
      await onCreateCheckpoint(classId, {
        question: question.trim(),
        language,
        topic,
      })
      setNotice('Learning checkpoint published! Students can now join and speak their answers.')
    } catch (err) {
      setError(err.message || 'Failed to create checkpoint.')
    } finally {
      setPublishing(false)
    }
  }

  return (
    <div className="page-body">
      <div className="page-header">
        <div>
          <h1 className="page-title">Checkpoints</h1>
          <p className="page-subtitle">Publish voice-first conceptual checkpoints for your students.</p>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {notice && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--soft-green)', color: '#2E7D32', fontSize: '13px', border: '1px solid var(--soft-green-border)' }}>
          {notice}
        </div>
      )}

      {/* Voice Checkpoint Generator Banner */}
      <div className="voice-checkpoint-banner">
        <div className="vcb-left">
          <button
            type="button"
            className={`vcb-mic-circle ${speech.listening ? 'recording' : ''}`}
            onClick={handleVoiceInput}
            aria-label="Create checkpoint by voice"
            title={speech.listening ? 'Listening... Tap to finish' : 'Tap to speak your checkpoint idea'}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" x2="12" y1="19" y2="22"></line>
            </svg>
          </button>
          <div className="vcb-text">
            <h3>{speech.listening ? 'Listening to your teaching prompt...' : 'Voice-First Checkpoint Creation'}</h3>
            <p>
              {speech.listening
                ? 'Speak clearly e.g. "Ask my class why we see lightning before we hear thunder." (Continuous recording)'
                : 'Tap the mic and speak your lesson goal. ClassPulse converts it into a concise student question.'}
            </p>
            {voicePrompt && <div style={{ fontSize: '12px', color: '#166534', marginTop: '4px', fontStyle: 'italic' }}>Spoken: "{voicePrompt}"</div>}
          </div>
        </div>
        <button
          type="button"
          className="btn-primary"
          style={{ minHeight: '38px', fontSize: '13px', whiteSpace: 'nowrap' }}
          onClick={handleVoiceInput}
        >
          {speech.listening ? '■ Stop & Generate' : '◉ Speak Prompt'}
        </button>
      </div>

      {/* Screen 4: Create Learning Checkpoint Form */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Create Learning Checkpoint</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Define a question and expected concepts.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="checkpoint-form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="checkpoint-class">
                Select Classroom <span className="req">*</span>
              </label>
              <select
                id="checkpoint-class"
                className="form-select"
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                required
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="checkpoint-topic">
                Select Topic <span className="req">*</span>
              </label>
              <select
                id="checkpoint-topic"
                className="form-select"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              >
                <option value="Light and Sound">Light and Sound</option>
                {!['Light and Sound', 'Photosynthesis', 'Adding Fractions', 'States of Matter', 'Cell Structure', 'Respiration'].includes(topic) && <option value={topic}>{topic}</option>}
                <option value="Photosynthesis">Photosynthesis</option>
                <option value="Adding Fractions">Adding Fractions</option>
                <option value="States of Matter">States of Matter</option>
                <option value="Cell Structure">Cell Structure</option>
                <option value="Respiration">Respiration</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label className="form-label" htmlFor="checkpoint-question">
                Question <span className="req">*</span>
              </label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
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
            <textarea
              id="checkpoint-question"
              className="form-textarea"
              maxLength={500}
              placeholder="Why do plants need sunlight for photosynthesis?"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              required
            />
            <div className="char-counter">{question.length}/500</div>
          </div>

          {/* Expected Concepts tags */}
          <div className="form-group">
            <label className="form-label">Expected Concepts</label>
            <div className="tags-container">
              {concepts.map((c) => (
                <span key={c} className="tag-pill green">
                  <span>{c}</span>
                  <button type="button" onClick={() => removeConcept(c)} aria-label={`Remove ${c}`}>
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                className="tag-inline-input"
                placeholder="+ Add concept..."
                value={conceptInput}
                onChange={(e) => setConceptInput(e.target.value)}
                onKeyDown={handleAddConcept}
              />
            </div>
          </div>

          {/* Common Misconceptions tags */}
          <div className="form-group">
            <label className="form-label">Common Misconceptions</label>
            <div className="tags-container">
              {misconceptions.map((m) => (
                <span key={m} className="tag-pill orange">
                  <span>{m}</span>
                  <button type="button" onClick={() => removeMisconception(m)} aria-label={`Remove ${m}`}>
                    ×
                  </button>
                </span>
              ))}
              <input
                type="text"
                className="tag-inline-input"
                placeholder="+ Add misconception..."
                value={misconceptionInput}
                onChange={(e) => setMisconceptionInput(e.target.value)}
                onKeyDown={handleAddMisconception}
              />
            </div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setQuestion('')
                setVoicePrompt('')
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy || publishing || speech.listening}>
              {publishing ? 'Publishing...' : 'Create Checkpoint →'}
            </button>
          </div>
        </form>
      </div>

      {/* Existing Checkpoints */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Existing Checkpoints ({checkpoints.length})</h2>
        </div>

        <div className="responses-list">
          {checkpoints.map((cp) => (
            <div key={cp.id} className="student-response-card" style={{ cursor: 'default' }}>
              <div className="src-left">
                <div className="src-avatar orange">
                  {cp.is_open ? '●' : '○'}
                </div>
                <div className="src-body">
                  <div className="src-top-meta">
                    <span className="src-name">“{cp.question}”</span>
                    <span className={`status-pill ${cp.is_open ? 'understood' : 'awaiting'}`}>
                      {cp.is_open ? 'Open' : 'Closed'}
                    </span>
                    <span className="lang-badge english">{cp.language}</span>
                  </div>
                  <div className="src-transcript">Published on {new Date(cp.created_at).toLocaleDateString()}</div>
                </div>
              </div>

              <div className="src-right">
                {cp.is_open && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px', color: '#B91C1C' }}
                    onClick={() => onCloseCheckpoint(cp.id)}
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          ))}

          {checkpoints.length === 0 && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
              No checkpoints created yet for this class. Use the form above to launch one!
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
