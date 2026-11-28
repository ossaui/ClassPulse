import React, { useState } from 'react'

export function ResponsesView({
  classes = [],
  selectedClassId,
  dashboard,
  onOverrideAssessment,
  onExportCsv,
  onExportPdf,
  onCloseCheckpoint,
  onNavigate,
}) {
  const [selectedLang, setSelectedLang] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [activeStudent, setActiveStudent] = useState(null)
  const [overrideLevel, setOverrideLevel] = useState('understood')
  const [overrideNote, setOverrideNote] = useState('')
  const [savingOverride, setSavingOverride] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  const activeClass = classes.find((c) => c.id === selectedClassId) || classes[0]
  const students = dashboard?.students || []

  // Filter students
  const filtered = students.filter((s) => {
    const matchesSearch = !searchQuery || s.pseudonym.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  })

  async function handleSaveOverride(e) {
    e.preventDefault()
    if (!activeStudent?.latest_response_id) {
      setError('No response found to override.')
      return
    }
    if (!overrideNote.trim()) {
      setError('Please provide a note explaining your override reason.')
      return
    }
    setSavingOverride(true)
    setError('')
    try {
      await onOverrideAssessment(activeStudent.latest_response_id, {
        understanding_level: overrideLevel,
        override_note: overrideNote.trim(),
        concepts_understood: activeStudent.understanding_level === 'understood' ? ['Verified by teacher'] : [],
        concepts_missing: [],
        misconception: overrideLevel === 'understood' ? null : activeStudent.misconception,
        evidence: activeStudent.evidence || [activeStudent.transcript || 'Spoken classroom explanation'],
        confidence: 1.0,
        needs_teacher_help: overrideLevel === 'needs_support',
        language_detected: 'en-IN',
        model_version: 'teacher-override',
      })
      setNotice(`Assessment updated for ${activeStudent.pseudonym}!`)
      setActiveStudent(null)
      setOverrideNote('')
    } catch (err) {
      setError(err.message || 'Failed to override assessment.')
    } finally {
      setSavingOverride(false)
    }
  }

  return (
    <div className="page-body">
      {/* Screen 6 Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: '36px', padding: '6px 12px', fontSize: '13px' }}
            onClick={() => onNavigate('dashboard')}
          >
            ← Back
          </button>
          <div>
            <h1 className="page-title">Checkpoint Responses</h1>
            <p className="page-subtitle">
              Class {activeClass?.name || ''} • Concept coverage signals, not marks or rankings.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          {activeClass && (
            <>
              <button type="button" className="btn-secondary" onClick={() => onExportCsv(activeClass.id)} title="Download CSV report">
                📥 Export CSV
              </button>
              <button type="button" className="btn-secondary" onClick={() => onExportPdf(activeClass.id)} title="Download PDF report">
                📄 Export PDF
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--soft-green)', color: '#2E7D32', fontSize: '13px', border: '1px solid var(--soft-green-border)' }}>
          {notice}
        </div>
      )}

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {/* Screen 6 Filters Row */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div className="filter-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: '600' }}>Filter by language:</span>
            <select
              className="form-select"
              style={{ minHeight: '36px', width: 'auto', padding: '4px 10px', fontSize: '13px' }}
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
            >
              <option value="All">All</option>
              <option value="English">English</option>
              <option value="Hindi">हिंदी</option>
              <option value="Marathi">मराठी</option>
              <option value="Konkani">कोंकणी</option>
            </select>
          </div>

          <div className="search-box" style={{ width: '240px' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              placeholder="Search student ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search student ID"
            />
          </div>
        </div>
      </div>

      {/* Responses List (Reference Screen 6) */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Student Explanations ({filtered.length})</h2>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Tap any student to view evidence or adjust signals</span>
        </div>

        <div className="responses-list">
          {filtered.map((s, idx) => {
            const avatarColor = idx % 4 === 0 ? 'green' : idx % 4 === 1 ? 'blue' : idx % 4 === 2 ? 'purple' : 'orange'
            const langClass = s.transcript && /[\u0900-\u097F]/.test(s.transcript) ? 'hindi' : 'english'
            const langLabel = langClass === 'hindi' ? 'Hindi' : 'English'

            return (
              <div
                key={s.pseudonym}
                className="student-response-card"
                onClick={() => {
                  setActiveStudent(s)
                  setOverrideLevel(s.understanding_level || 'understood')
                }}
              >
                <div className="src-left">
                  <div className={`src-avatar ${avatarColor}`}>
                    {s.pseudonym.slice(0, 3).toUpperCase()}
                  </div>
                  <div className="src-body">
                    <div className="src-top-meta">
                      <span className="src-name">{s.pseudonym}</span>
                      <span className={`lang-badge ${langClass}`}>{langLabel}</span>
                      <span className="src-time">Latest submission</span>
                      {s.is_override && (
                        <span style={{ fontSize: '11px', color: '#4F46E5', fontWeight: '700' }}>
                          [Teacher Overridden]
                        </span>
                      )}
                    </div>
                    <div className="src-transcript">
                      {s.latest_input_method === 'teachback' ? `Teach-Back: "${s.transcript}"` : s.transcript ? `"${s.transcript}"` : s.response_count > 0 ? 'Response captured' : 'Awaiting student response'}
                    </div>
                    {s.misconception && (
                      <div style={{ fontSize: '12px', color: '#B91C1C', marginTop: '2px', fontWeight: '500' }}>
                        Misconception: {s.misconception}
                      </div>
                    )}
                  </div>
                </div>

                <div className="src-right">
                  <span className={`status-pill ${s.understanding_level || 'awaiting'}`}>
                    {s.understanding_level?.replace('_', ' ') || (s.response_count ? 'Received' : 'Awaiting')}
                  </span>
                  {s.needs_teacher_help && (
                    <span style={{ fontSize: '11px', fontWeight: '700', color: '#DC2626', background: '#FEE2E2', padding: '3px 8px', borderRadius: '9999px' }}>
                      Follow-up
                    </span>
                  )}
                  <span style={{ color: 'var(--text-muted)', fontSize: '18px' }} aria-hidden="true">›</span>
                </div>
              </div>
            )
          })}

          {filtered.length === 0 && (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '32px' }}>
              No responses found matching your filter criteria.
            </p>
          )}
        </div>
      </div>

      {/* Override / Student Detail Modal */}
      {activeStudent && (
        <div className="modal-overlay" onClick={() => setActiveStudent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '18px', fontWeight: '800' }}>
                Review: {activeStudent.pseudonym}
              </h2>
              <button
                type="button"
                onClick={() => setActiveStudent(null)}
                style={{ fontSize: '20px', color: 'var(--text-muted)', padding: '4px' }}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: '10px', padding: '14px' }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Student's Spoken Explanation
              </span>
              <p style={{ fontSize: '14px', color: 'var(--text-primary)', marginTop: '4px', fontStyle: 'italic', lineHeight: '1.45' }}>
                {activeStudent.latest_input_method === 'teachback' && (
                  <p>First answer: {activeStudent.first_transcript}<br />Teach-Back:</p>
                )}
                {activeStudent.transcript ? `"${activeStudent.transcript}"` : 'No transcript recorded yet.'}
              </p>
            </div>

            {activeStudent.misconception && (
              <div style={{ background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: '10px', padding: '12px', fontSize: '13px', color: '#92400E' }}>
                <strong>Misconception detected:</strong> {activeStudent.misconception}
              </div>
            )}

            {activeStudent.override_note && (
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '10px', padding: '12px', fontSize: '13px', color: '#1E40AF' }}>
                <strong>Previous Teacher Note:</strong> {activeStudent.override_note}
              </div>
            )}

            <form onSubmit={handleSaveOverride} className="form-stack">
              <div className="form-group">
                <label className="form-label" htmlFor="override-level">
                  Adjust Understanding Level
                </label>
                <select
                  id="override-level"
                  className="form-select"
                  value={overrideLevel}
                  onChange={(e) => setOverrideLevel(e.target.value)}
                >
                  <option value="understood">Understood (Explains the core reason)</option>
                  <option value="partial">Partly Understood (Knows procedure, needs reason)</option>
                  <option value="needs_support">Needs Support (Has conceptual gap)</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="override-note">
                  Teacher Reason Note <span className="req">*</span>
                </label>
                <textarea
                  id="override-note"
                  className="form-textarea"
                  placeholder="e.g. Student explained orally in Hindi during class discussion that parts must be equal."
                  required
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                />
              </div>

              <div className="form-actions">
                <button type="button" className="btn-secondary" onClick={() => setActiveStudent(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={savingOverride}>
                  {savingOverride ? 'Saving...' : 'Save Assessment Override'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
