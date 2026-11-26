import React from 'react'

export function Topbar({ user = { name: 'Teacher', role: 'Teacher', email: '' }, onOpenAssistant }) {
  const initials = user.name ? user.name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase() : 'AN'

  return (
    <header className="topbar">
      <div className="search-box">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input type="text" placeholder="Search classes, concepts..." aria-label="Search" />
      </div>

      <div className="topbar-actions">
        {onOpenAssistant && (
          <button type="button" className="btn-secondary" onClick={onOpenAssistant} style={{ minHeight: '38px', padding: '6px 14px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ color: 'var(--primary-green)' }}>◉</span>
            <span>Ask ClassPulse</span>
          </button>
        )}

        <button type="button" className="icon-btn" aria-label="Notifications" title="Notifications">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
            <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
          </svg>
          <span className="notification-dot" aria-hidden="true"></span>
        </button>

        <div className="user-profile">
          <div className="user-avatar">{initials}</div>
          <div className="user-meta">
            <span className="user-name">{user.name || 'Teacher'}</span>
            <span className="user-role">{user.role || 'Teacher'}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
