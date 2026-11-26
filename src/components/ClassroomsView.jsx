import React, { useState } from 'react'

export function ClassroomsView({
  classes = [],
  onCreateClass,
  onRotateCode,
  onDeleteClass,
  busy = false,
}) {
  const [className, setClassName] = useState('')
  const [grade, setGrade] = useState('Class 8')
  const [consent, setConsent] = useState(false)
  const [studentInput, setStudentInput] = useState('')
  const [students, setStudents] = useState(['S01', 'S02', 'S03', 'S04'])
  const [error, setError] = useState('')
  const [createdNotice, setCreatedNotice] = useState('')

  function handleAddStudent(e) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      const val = studentInput.trim().replace(',', '')
      if (val && !students.includes(val)) {
        setStudents([...students, val])
        setStudentInput('')
      }
    }
  }

  function removeStudent(st) {
    setStudents(students.filter((s) => s !== st))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!consent) {
      setError('Guardian consent confirmation is required before creating a class.')
      return
    }
    setError('')
    try {
      const fullClassName = grade ? `${className.trim()} (${grade})` : className.trim()
      const res = await onCreateClass({
        name: fullClassName,
        guardian_consent: consent,
        retain_audio: false,
      })
      setClassName('')
      setConsent(false)
      setCreatedNotice(`Classroom created! Share student class code: ${res?.code || 'Generated'}`)
    } catch (err) {
      setError(err.message || 'Failed to create classroom.')
    }
  }

  return (
    <div className="page-body">
      <div className="page-header">
        <div>
          <h1 className="page-title">Classrooms</h1>
          <p className="page-subtitle">Manage your classes, student codes, and pseudonymous rosters.</p>
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {createdNotice && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--soft-green)', color: '#2E7D32', fontSize: '13px', border: '1px solid var(--soft-green-border)' }}>
          {createdNotice}
        </div>
      )}

      {/* Screen 2: Create New Classroom Form Layout */}
      <div className="form-card-layout">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Create New Classroom</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Set up a new class and add your students.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label className="form-label" htmlFor="classroom-name">
                Class name <span className="req">*</span>
              </label>
              <input
                id="classroom-name"
                className="form-input"
                type="text"
                placeholder="Class 8 - A"
                required
                value={className}
                onChange={(e) => setClassName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="classroom-grade">
                Grade <span className="req">*</span>
              </label>
              <select
                id="classroom-grade"
                className="form-select"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
              >
                <option value="Class 6">Class 6</option>
                <option value="Class 7">Class 7</option>
                <option value="Class 8">Class 8</option>
                <option value="Class 9">Class 9</option>
                <option value="Class 10">Class 10</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                Add Students (optional)
              </label>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '-4px' }}>
                Enter student identifiers (e.g., S01, S02, S03...)
              </p>
              <div className="tags-container">
                {students.map((st) => (
                  <span key={st} className="tag-pill">
                    <span>{st}</span>
                    <button type="button" onClick={() => removeStudent(st)} aria-label={`Remove ${st}`}>
                      ×
                    </button>
                  </span>
                ))}
                <input
                  type="text"
                  className="tag-inline-input"
                  placeholder="Add student ID..."
                  value={studentInput}
                  onChange={(e) => setStudentInput(e.target.value)}
                  onKeyDown={handleAddStudent}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', marginTop: '6px' }}>
              <input
                id="consent-check"
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                style={{ marginTop: '3px', accentColor: 'var(--primary-green)' }}
              />
              <label htmlFor="consent-check" style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.4' }}>
                I confirm that appropriate school / guardian consent has been obtained. Audio is not retained by default and pseudonyms are used.
              </label>
            </div>

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setClassName('')}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Creating...' : 'Create Classroom →'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Tip Card (Reference Screen 2) */}
        <aside className="tip-card">
          <div className="tip-header">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"></path>
            </svg>
            <span>Tip</span>
          </div>
          <p className="tip-text">
            Use simple pseudonymous IDs (e.g., S01, S02) to maintain student privacy. Real names and school roll numbers are never required.
          </p>
          <div className="tip-leaf-art">
            <svg width="120" height="120" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11 20A7 7 0 0 1 4 13c0-4 3.5-7.5 7-10 3.5 2.5 7 6 7 10a7 7 0 0 1-7 7Z"></path>
            </svg>
          </div>
        </aside>
      </div>

      {/* Existing Classrooms List */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Existing Classrooms ({classes.length})</h2>
        </div>

        <div className="responses-list">
          {classes.map((c) => (
            <div key={c.id} className="student-response-card" style={{ cursor: 'default' }}>
              <div className="src-left">
                <div className="src-avatar green">
                  {c.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="src-body">
                  <div className="src-top-meta">
                    <span className="src-name">{c.name}</span>
                    <span className="lang-badge english">Code: {c.code}</span>
                  </div>
                  <div className="src-transcript">
                    Student access code: <strong>{c.code}</strong> • Created {new Date(c.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div className="src-right">
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px' }}
                  onClick={() => onRotateCode(c.id)}
                  title="Generate a new class code"
                >
                  Rotate Code
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: '34px', padding: '4px 10px', fontSize: '12px', color: '#B91C1C' }}
                  onClick={() => {
                    if (window.confirm(`Delete class "${c.name}" and all associated student data?`)) {
                      onDeleteClass(c.id)
                    }
                  }}
                  title="Delete class"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

          {classes.length === 0 && (
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', textAlign: 'center', padding: '20px' }}>
              No classrooms created yet. Use the form above to add your first class!
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
