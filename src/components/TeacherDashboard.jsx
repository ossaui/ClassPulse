import React from 'react'

export function TeacherDashboard({
  classes = [],
  selectedClassId,
  onSelectClass,
  checkpointId,
  onSelectCheckpoint,
  checkpointOptions,
  dashboard,
  loading,
  error,
  onNavigate,
  onOpenVoiceCheckpoint,
  onCloseCheckpoint,
  onExportCsv,
  onExportPdf,
  onSelectStudent,
  onSeedDemo,
}) {

  const activeClass = classes.find((c) => c.id === selectedClassId) || classes[0]
  const checkpoints = dashboard?.checkpoints || []
  const activeCheckpoint = checkpoints.find((c) => c.id === dashboard?.checkpoint_id)

  const totalClasses = classes.length
  const totalStudents = dashboard?.students?.length || 0
  const totalCheckpoints = checkpoints.length
  const totalResponses = dashboard?.responses || 0

  return (
    <div className="page-body">
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome back!</h1>
          <p className="page-subtitle">Here's what's happening with your classes today.</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          {classes.length > 0 && (
            <select
              className="form-select"
              style={{ minHeight: '38px', padding: '6px 12px', fontSize: '13px' }}
              value={selectedClassId}
              onChange={(e) => onSelectClass(e.target.value)}
              aria-label="Select class"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          )}
          {checkpointOptions.length > 0 && (
            <select className="form-select" aria-label="Select checkpoint" value={checkpointId} onChange={(event) => onSelectCheckpoint(event.target.value)}>
              <option value="">Latest open checkpoint</option>
              {checkpointOptions.map((checkpoint) => <option key={checkpoint.id} value={checkpoint.id}>{checkpoint.question}</option>)}
            </select>
          )}
        </div>
      </div>

      {error && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: '#FEE2E2', color: '#B91C1C', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {/* Stats Cards Row (Reference Screen 1) */}
      <section className="stats-row" aria-label="Key metrics">
        <div className="stat-box">
          <div className="stat-icon-wrap green">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-num">{totalClasses}</div>
            <div className="stat-title">Classrooms</div>
            <div className="stat-sub">Total active classes</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap blue">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-num">{totalStudents}</div>
            <div className="stat-title">Students</div>
            <div className="stat-sub">Pseudonymous IDs</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap purple">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-num">{Math.max(1, totalCheckpoints)}</div>
            <div className="stat-title">Science Topics</div>
            <div className="stat-sub">Created</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap orange">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 11l3 3L22 4"></path>
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-num">{totalCheckpoints}</div>
            <div className="stat-title">Checkpoints</div>
            <div className="stat-sub">Published</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap cyan">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          </div>
          <div className="stat-content">
            <div className="stat-num">{totalResponses}</div>
            <div className="stat-title">Responses</div>
            <div className="stat-sub">Distinct students</div>
          </div>
        </div>
      </section>

      {/* Two-Column Layout (Recent Activity & Quick Actions) */}
      <div className="dashboard-grid">
        {/* Left Column: Recent Activity */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Recent Activity</h2>
            <button type="button" className="card-link" onClick={() => onNavigate('responses')}>
              <span>View all</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>

          <div className="activity-list">
            {dashboard?.students?.filter((s) => s.understanding_level).slice(0, 4).map((s, idx) => (
              <div className="activity-item" key={s.student_id || idx}>
                <span className={`activity-dot ${s.understanding_level === 'understood' ? 'green' : s.understanding_level === 'partial' ? 'orange' : 'purple'}`}></span>
                <div className="activity-content">
                  <div className="activity-title">
                    {s.pseudonym} {s.latest_input_method === 'teachback' ? 'completed Teach-Back for' : 'answered'} '{activeCheckpoint?.question?.slice(0, 36) || 'Science checkpoint'}…'
                  </div>
                  <div className="activity-desc">
                    Level: {s.understanding_level?.replace('_', ' ')} {s.misconception ? `· Misconception: ${s.misconception}` : ''}
                  </div>
                </div>
                <div className="activity-time">Just now</div>
              </div>
            ))}

            {(!dashboard || !dashboard.students?.some((s) => s.understanding_level)) && (
              <div style={{ color: 'var(--text-secondary)', fontSize: '13px', padding: '12px 0' }}>
                No student responses recorded yet. Share class code <strong>{activeClass?.code || '...'}</strong> with students to start collecting spoken answers.
              </div>
            )}
          </div>

          {onSeedDemo && (
            <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
              <button type="button" className="btn-secondary" onClick={onSeedDemo} style={{ fontSize: '12px', minHeight: '36px', width: '100%' }}>
                ⚡ Load clearly labelled demo replay
              </button>
            </div>
          )}
        </div>

        {/* Right Column: Quick Actions */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Quick Actions</h2>
          </div>

          <div className="quick-actions-list">
            <button type="button" className="quick-action-btn green" onClick={() => onNavigate('classrooms')}>
              <div className="qa-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="5" x2="12" y2="19"></line>
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                </svg>
                <span>Create Classroom</span>
              </div>
              <span>→</span>
            </button>

            <button type="button" className="quick-action-btn blue" onClick={() => onNavigate('topics')}>
              <div className="qa-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                <span>Add Science Topic</span>
              </div>
              <span>→</span>
            </button>

            <button type="button" className="quick-action-btn purple" onClick={() => onNavigate('checkpoints')}>
              <div className="qa-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                  <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
                  <line x1="12" x2="12" y1="19" y2="22"></line>
                </svg>
                <span>Create Checkpoint (Voice-First)</span>
              </div>
              <span>→</span>
            </button>

            <button type="button" className="quick-action-btn orange" onClick={() => onNavigate('guide')}>
              <div className="qa-left">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                  <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
                <span>Steps to Use & How It Helps</span>
              </div>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Checkpoint Pulse & Learning Signals */}
      {dashboard && (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Classroom Learning Pulse</h2>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                Concept coverage signals, never scores or marks. Alphabetical pseudonyms.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {activeClass && (
                <>
                  <button type="button" className="btn-secondary" style={{ fontSize: '12px', minHeight: '36px' }} onClick={() => onExportCsv(activeClass.id)}>
                    📥 Export CSV
                  </button>
                  <button type="button" className="btn-secondary" style={{ fontSize: '12px', minHeight: '36px' }} onClick={() => onExportPdf(activeClass.id)}>
                    📄 Export PDF
                  </button>
                </>
              )}
              {activeCheckpoint?.is_open && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: '12px', minHeight: '36px', color: '#B91C1C' }}
                  onClick={() => onCloseCheckpoint(activeCheckpoint.id)}
                >
                  Close Checkpoint
                </button>
              )}
            </div>
          </div>

          {activeCheckpoint && (
            <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
                  Active Question {activeCheckpoint.is_open ? '• Open' : '• Closed'}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Language: {activeCheckpoint.language}</span>
              </div>
              <p style={{ fontSize: '15px', fontWeight: '600', color: 'var(--text-primary)' }}>“{activeCheckpoint.question}”</p>
            </div>
          )}

          {/* Breakdown Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '24px' }}>
            <div style={{ background: 'var(--understood-bg)', border: '1px solid #D1EFC9', borderRadius: '12px', padding: '14px' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--understood-text)' }}>{dashboard.understood}</div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--understood-text)' }}>Understood</div>
              <div style={{ fontSize: '11px', color: '#335328' }}>Explains the core reason</div>
            </div>

            <div style={{ background: 'var(--partly-bg)', border: '1px solid #FDE68A', borderRadius: '12px', padding: '14px' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--partly-text)' }}>{dashboard.partial}</div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--partly-text)' }}>Partly Understood</div>
              <div style={{ fontSize: '11px', color: '#78350F' }}>Knows steps, needs reason</div>
            </div>

            <div style={{ background: 'var(--support-bg)', border: '1px solid #FECACA', borderRadius: '12px', padding: '14px' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--support-text)' }}>{dashboard.needs_support}</div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--support-text)' }}>Needs Support</div>
              <div style={{ fontSize: '11px', color: '#991B1B' }}>Identified conceptual gap</div>
            </div>

            <div style={{ background: 'var(--help-bg)', border: '1px solid #BFDBFE', borderRadius: '12px', padding: '14px' }}>
              <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--help-text)' }}>{dashboard.needs_teacher_help}</div>
              <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--help-text)' }}>Teacher Follow-up</div>
              <div style={{ fontSize: '11px', color: '#1E40AF' }}>Flagged for support</div>
            </div>
          </div>

          {/* Top Misconceptions list */}
          {dashboard.misconceptions && dashboard.misconceptions.length > 0 && (
            <div style={{ marginBottom: '20px', background: '#FFFBEB', border: '1px solid #FCD34D', borderRadius: '12px', padding: '14px 18px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: '700', color: '#92400E', marginBottom: '8px' }}>
                ⚠️ Most Common Misconceptions in this Checkpoint
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {dashboard.misconceptions.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#78350F' }}>
                    <span>• {m.text}</span>
                    <strong>{m.count} student{m.count === 1 ? '' : 's'}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Student Roster Table (Alphabetical, Never Ranked) */}
          <div className="responses-list">
            {dashboard.students?.map((s) => (
              <div
                className="student-response-card"
                key={s.pseudonym}
                onClick={() => onSelectStudent && onSelectStudent(s)}
                title="Click to view explanation and override assessment"
              >
                <div className="src-left">
                  <div className={`src-avatar ${s.understanding_level === 'understood' ? 'green' : s.understanding_level === 'partial' ? 'orange' : s.understanding_level ? 'purple' : 'blue'}`}>
                    {s.pseudonym.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="src-body">
                    <div className="src-top-meta">
                      <span className="src-name">{s.pseudonym}</span>
                      {s.is_override && <span style={{ fontSize: '11px', color: '#4F46E5', fontWeight: '600' }}>[Teacher Overridden]</span>}
                    </div>
                    <div className="src-transcript">
                      {s.transcript ? `"${s.transcript}"` : s.response_count > 0 ? 'Response recorded' : 'Awaiting student response'}
                    </div>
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
                  <span style={{ color: 'var(--text-muted)' }} aria-hidden="true">›</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
