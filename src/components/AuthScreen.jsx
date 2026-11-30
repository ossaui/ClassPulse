import React, { useEffect, useState } from 'react'

export function AuthScreen({ onComplete, onStudentView, api, notice }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [message, setMessage] = useState('')

  // Start waking the hosted API while the teacher is still typing, so the free
  // instance is usually warm by the time they submit.
  useEffect(() => {
    api.ping?.().catch(() => {})
  }, [api])

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setSlow(false)
    setMessage('')
    const hint = setTimeout(() => setSlow(true), 4000)
    try {
      await api.authenticate(mode, { email: email.trim().toLowerCase(), password })
      onComplete()
    } catch (err) {
      const msg = err.message || 'Authentication failed. Please check credentials.'
      if (msg.toLowerCase().includes('already exists')) {
        setMessage('An account already exists for this email. Click "Sign in" below to enter your password.')
        setMode('login')
      } else {
        setMessage(msg)
      }
    } finally {
      clearTimeout(hint)
      setSlow(false)
      setBusy(false)
    }
  }

  async function handleDemoReplay() {
    setBusy(true)
    setSlow(false)
    setMessage('')
    const hint = setTimeout(() => setSlow(true), 4000)
    try {
      const demoId = globalThis.crypto.randomUUID()
      await api.authenticate('register', { email: `demo-${demoId}@example.com`, password: globalThis.crypto.randomUUID() })
      onComplete()
    } catch (err) {
      setMessage(err.message || 'Could not load demo.')
    } finally {
      clearTimeout(hint)
      setSlow(false)
      setBusy(false)
    }
  }

  return (
    <div className="student-page-wrap" style={{ display: 'grid', placeItems: 'center', padding: '24px' }}>
      <div className="card" style={{ width: '100%', maxWidth: '460px', padding: '40px 32px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div className="brand-text" style={{ fontSize: '26px', marginBottom: '8px' }}>
            Class<span>Pulse</span>
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
            {mode === 'login' ? 'Teacher Sign In' : 'Create Teacher Account'}
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Teachers own their classrooms and learning checkpoints.
          </p>
        </div>

        {message && (
          <div style={{ padding: '10px 14px', borderRadius: '8px', background: message.includes('already exists') ? '#FEF3C7' : '#FEE2E2', color: message.includes('already exists') ? '#B45309' : '#B91C1C', fontSize: '13px', marginBottom: '16px' }}>
            {message}
          </div>
        )}

        {notice && <p role="status" className="page-subtitle">{notice}</p>}
        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-group">
            <label className="form-label" htmlFor="auth-email">
              Email Address <span className="req">*</span>
            </label>
            <input
              id="auth-email"
              className="form-input"
              type="email"
              required
              placeholder="teacher@school.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="auth-password">
              Password <span className="req">*</span>
            </label>
            <input
              id="auth-password"
              className="form-input"
              type="password"
              minLength={6}
              required
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            style={{ width: '100%', minHeight: '46px', marginTop: '10px' }}
            disabled={busy}
          >
            {busy ? (slow ? 'Waking the server…' : 'Please wait...') : mode === 'login' ? 'Sign In →' : 'Create Account →'}
          </button>
          {slow && (
            <p role="status" style={{ fontSize: '12px', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '8px' }}>
              The demo server sleeps when idle and can take up to a minute to wake. This first request is slow, later ones are instant.
            </p>
          )}
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '24px', textAlign: 'center', paddingTop: '20px', borderTop: '1px solid var(--border-light)' }}>
          <button
            type="button"
            style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}
            onClick={() => {
              setMessage('')
              setMode(mode === 'login' ? 'register' : 'login')
            }}
          >
            {mode === 'login' ? 'Need an account? Register here' : 'Already have an account? Sign in'}
          </button>

          <button
            type="button"
            className="btn-secondary"
            style={{ fontSize: '12px', minHeight: '38px', color: 'var(--primary-green)' }}
            onClick={handleDemoReplay}
            disabled={busy}
          >
            ⚡ Quick Demo Sign In
          </button>
        </div>
      </div>
      <button type="button" className="btn-secondary" onClick={onStudentView}>Join as a student</button>
    </div>
  )
}
