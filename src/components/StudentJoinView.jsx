import React, { useState } from 'react'

export function StudentJoinView({ onJoined, api, onSwitchToTeacher }) {
  const [classCode, setClassCode] = useState('')
  const [pseudonym, setPseudonym] = useState('')
  const [consent, setConsent] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    if (!consent) {
      setMessage('Please check the consent box before joining.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      await api.joinStudent({
        class_code: classCode.trim().toUpperCase(),
        pseudonym: pseudonym.trim(),
        consent: true,
      })
      onJoined()
    } catch (err) {
      setMessage(err.message || 'Could not join class. Check your class code.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="student-page-wrap" style={{ display: 'grid', placeItems: 'center', padding: '20px' }}>
      <div className="card" style={{ width: '100%', maxWidth: '460px', padding: '36px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div className="brand-text" style={{ fontSize: '24px', marginBottom: '8px' }}>
            Class<span>Pulse</span>
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
            Student Voice Check-in
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Join with your class code. Use a pseudonym or assigned ID (e.g. S01).
          </p>
        </div>

        {message && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px', marginBottom: '16px' }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label className="form-label" htmlFor="student-class-code">
              Class code <span className="req">*</span>
            </label>
            <input
              id="student-class-code"
              className="form-input"
              type="text"
              maxLength="8"
              required
              placeholder="e.g. 6-letter code"
              style={{ textTransform: 'uppercase', letterSpacing: '2px', fontWeight: '700' }}
              value={classCode}
              onChange={(e) => setClassCode(e.target.value.toUpperCase())}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="student-pseudonym">
              Pseudonym or Student ID <span className="req">*</span>
            </label>
            <input
              id="student-pseudonym"
              className="form-input"
              type="text"
              maxLength="40"
              required
              placeholder="e.g. S01 or Blue Kite"
              value={pseudonym}
              onChange={(e) => setPseudonym(e.target.value)}
            />
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Do not enter your full real name. Use an assigned label your teacher recognizes.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginTop: '4px' }}>
            <input
              id="student-consent"
              type="checkbox"
              required
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              style={{ marginTop: '3px', accentColor: 'var(--primary-green)' }}
            />
            <label htmlFor="student-consent" style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
              I understand that my editable explanation is shared with my teacher to plan learning support, not to grade or rank me.
            </label>
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', minHeight: '46px', marginTop: '10px' }}
            disabled={busy}
          >
            {busy ? 'Joining...' : 'Join Class →'}
          </button>
        </form>

        <div style={{ marginTop: '24px', textAlign: 'center', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
          <button
            type="button"
            style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}
            onClick={onSwitchToTeacher}
          >
            Are you a teacher? Switch to Teacher Space
          </button>
        </div>
      </div>
    </div>
  )
}
