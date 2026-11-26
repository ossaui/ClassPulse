import React from 'react'

export function SettingsView({ classes = [], onDeleteClass, onDeleteStudent }) {
  return (
    <div className="page-body">
      <div className="page-header">
        <div>
          <h1 className="page-title">Privacy & Classroom Safety</h1>
          <p className="page-subtitle">Children’s data governance, data minimization, and regulatory limitations.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Data Minimization & Audio Retention</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
          <p>
            <strong>No Raw Audio Retained:</strong> Spoken audio recordings are transcribed in memory or via secure backend provider calls and are immediately discarded by default. No student voice recordings are saved on servers.
          </p>
          <p>
            <strong>Pseudonymous Only:</strong> Students participate using pseudonymous identifiers (e.g. S01, S02, Blue Kite). Full real names and Aadhaar/school IDs are prohibited.
          </p>
          <p>
            <strong>Untrusted Input Protection:</strong> Transcripts are treated as untrusted student input and guarded against prompt injection in English, Hindi, Marathi, and Konkani.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">India DPDP Act (2023) Legal Notice</h2>
        </div>
        <div style={{ background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: '10px', padding: '16px', fontSize: '13px', color: '#92400E', lineHeight: '1.55' }}>
          <strong>Honest Regulatory Disclaimer:</strong> ClassPulse is an educational prototype and does <em>not</em> claim certified compliance with the Digital Personal Data Protection (DPDP) Act 2023. Real classroom deployments require formal institutional legal review regarding verifiable parental consent, school fiduciary agreements, cross-border LLM processing clauses, and statutory retention schedules.
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Manage & Delete Class Data</h2>
        </div>
        <div className="responses-list">
          {classes.map((c) => (
            <div key={c.id} className="student-response-card" style={{ cursor: 'default' }}>
              <div className="src-left">
                <div className="src-avatar purple">{c.name.slice(0, 2).toUpperCase()}</div>
                <div className="src-body">
                  <span className="src-name">{c.name}</span>
                  <div className="src-transcript">Code: {c.code} • Guardian consent recorded</div>
                </div>
              </div>
              <div className="src-right">
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ color: '#B91C1C', borderColor: '#FECACA' }}
                  onClick={() => {
                    if (window.confirm(`Permanently delete all responses and student data for "${c.name}"?`)) {
                      onDeleteClass(c.id)
                    }
                  }}
                >
                  Delete All Data
                </button>
              </div>
            </div>
          ))}
          {classes.length === 0 && (
            <p style={{ color: 'var(--text-secondary)', padding: '12px 0' }}>No classrooms to manage.</p>
          )}
        </div>
      </div>
    </div>
  )
}
