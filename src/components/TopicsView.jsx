import React, { useState } from 'react'

export function TopicsView({ classes = [] }) {
  const [topicName, setTopicName] = useState('Photosynthesis')
  const [subject, setSubject] = useState('Science')
  const [description, setDescription] = useState(
    'The process by which plants convert light energy into chemical energy.'
  )
  const [notice, setNotice] = useState('')

  const [topicsList, setTopicsList] = useState([
    {
      id: 't-1',
      name: 'Photosynthesis',
      subject: 'Science',
      description: 'The process by which plants convert light energy into chemical energy.',
      checkpointsCount: 2,
    },
    {
      id: 't-2',
      name: 'Adding Fractions',
      subject: 'Mathematics',
      description: 'Why fractions need equal-sized parts before direct addition.',
      checkpointsCount: 3,
    },
    {
      id: 't-3',
      name: 'States of Matter',
      subject: 'Science',
      description: 'Changes in particle arrangement and kinetic energy between solid, liquid, and gas.',
      checkpointsCount: 1,
    },
  ])

  function handleCreateTopic(e) {
    e.preventDefault()
    if (!topicName.trim()) return
    const newTopic = {
      id: `t-${Date.now()}`,
      name: topicName.trim(),
      subject,
      description: description.trim(),
      checkpointsCount: 0,
    }
    setTopicsList([newTopic, ...topicsList])
    setTopicName('')
    setDescription('')
    setNotice(`Topic "${newTopic.name}" added successfully!`)
  }

  return (
    <div className="page-body">
      <div className="page-header">
        <div>
          <h1 className="page-title">Science & Math Topics</h1>
          <p className="page-subtitle">Organise concepts and misconceptions by curricular subject.</p>
        </div>
      </div>

      {notice && (
        <div style={{ padding: '12px 16px', borderRadius: '8px', background: 'var(--soft-green)', color: '#2E7D32', fontSize: '13px', border: '1px solid var(--soft-green-border)' }}>
          {notice}
        </div>
      )}

      {/* Screen 3: Create Science Topic Form */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Create Science Topic</h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              Add a new topic for your classroom.
            </p>
          </div>
        </div>

        <form onSubmit={handleCreateTopic} className="form-stack">
          <div className="form-group">
            <label className="form-label" htmlFor="topic-name">
              Topic name <span className="req">*</span>
            </label>
            <input
              id="topic-name"
              className="form-input"
              type="text"
              required
              placeholder="Photosynthesis"
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="topic-subject">
              Subject <span className="req">*</span>
            </label>
            <select
              id="topic-subject"
              className="form-select"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              <option value="Science">Science</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Environmental Studies">Environmental Studies</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="topic-desc">
              Description
            </label>
            <textarea
              id="topic-desc"
              className="form-textarea"
              maxLength={500}
              placeholder="The process by which plants convert light energy into chemical energy."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <div className="char-counter">{description.length}/500</div>
          </div>

          <div className="form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setTopicName('')
                setDescription('')
              }}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Topic
            </button>
          </div>
        </form>
      </div>

      {/* Existing Topics List */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Curricular Topics ({topicsList.length})</h2>
        </div>

        <div className="responses-list">
          {topicsList.map((t) => (
            <div key={t.id} className="student-response-card" style={{ cursor: 'default' }}>
              <div className="src-left">
                <div className="src-avatar purple">
                  {t.name.slice(0, 2).toUpperCase()}
                </div>
                <div className="src-body">
                  <div className="src-top-meta">
                    <span className="src-name">{t.name}</span>
                    <span className="topic-pill">{t.subject}</span>
                  </div>
                  <div className="src-transcript">{t.description}</div>
                </div>
              </div>
              <div className="src-right">
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {t.checkpointsCount} checkpoint{t.checkpointsCount === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
