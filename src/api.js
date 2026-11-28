const API_ROOT = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '')

function sessionKey(role = 'teacher') { return `classpulse-${role}-token` }
export function hasSession(role = 'teacher') { return Boolean(sessionStorage.getItem(sessionKey(role))) }
export function getToken(role = 'teacher') { return sessionStorage.getItem(sessionKey(role)) || undefined }
export function clearToken(role = 'teacher') { sessionStorage.removeItem(sessionKey(role)) }
function readCookie(name) { return document.cookie.split('; ').find((entry) => entry.startsWith(`${name}=`))?.split('=').slice(1).join('') }

async function request(path, { method = 'GET', body, token, signal, headers = {} } = {}) {
  const isForm = body instanceof FormData
  const role = path.startsWith('/student/') || path === '/voice/transcribe' ? 'student' : 'teacher'
  const csrf = readCookie(`classpulse_${role}_csrf`) || sessionStorage.getItem(`classpulse_${role}_csrf`) || readCookie('classpulse_csrf') || sessionStorage.getItem('classpulse_csrf') || ''
  const response = await fetch(`${API_ROOT}${path}`, {
    method,
    signal,
    credentials: 'include',
    headers: {
      ...(isForm ? {} : body ? { 'Content-Type': 'application/json' } : {}),
      ...(token && token !== 'cookie-session' ? { Authorization: `Bearer ${token}` } : {}),
      ...(['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) ? { 'X-CSRF-Token': csrf } : {}),
      ...headers,
    },
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    const error = new Error(typeof data.detail === 'string' ? data.detail : 'Something went wrong. Please try again.')
    error.status = response.status
    throw error
  }
  return response.status === 204 ? null : response.json()
}

export const api = {
  async authenticate(mode, credentials) {
    const data = await request(`/auth/${mode}`, { method: 'POST', body: credentials })
    sessionStorage.setItem(sessionKey('teacher'), 'cookie-session')
    if (data?.csrf_token) {
      sessionStorage.setItem('classpulse_teacher_csrf', data.csrf_token)
    }
    return data
  },
  logoutTeacher() {
    clearToken('teacher')
    sessionStorage.removeItem('classpulse_csrf')
  },
  listClasses(token, signal) {
    return request('/classes', { token, signal })
  },
  createClass(token, body) {
    return request('/classes', { method: 'POST', token, body })
  },
  updateClass(token, classId, body) {
    return request(`/classes/${classId}`, { method: 'PATCH', token, body })
  },
  deleteClass(token, classId) {
    return request(`/classes/${classId}`, { method: 'DELETE', token })
  },
  rotateClassCode(token, classId) {
    return request(`/classes/${classId}/rotate-code`, { method: 'POST', token })
  },
  deleteStudent(token, classId, studentId) {
    return request(`/classes/${classId}/students/${studentId}`, { method: 'DELETE', token })
  },
  createCheckpoint(token, classId, body) {
    return request(`/classes/${classId}/checkpoints`, { method: 'POST', token, body })
  },
  generateVoiceCheckpoint(token, classId, body) {
    return request(`/classes/${classId}/checkpoints/from-voice`, { method: 'POST', token, body })
  },
  updateCheckpoint(token, checkpointId, body) {
    return request(`/checkpoints/${checkpointId}`, { method: 'PATCH', token, body })
  },
  closeCheckpoint(token, checkpointId) {
    return request(`/checkpoints/${checkpointId}/close`, { method: 'POST', token })
  },
  deleteCheckpoint(token, checkpointId) {
    return request(`/checkpoints/${checkpointId}`, { method: 'DELETE', token })
  },
  checkpointSummary(token, checkpointId, signal) {
    return request(`/checkpoints/${checkpointId}/summary`, { token, signal })
  },
  dashboard(token, classId, signal, checkpointId) {
    const query = checkpointId ? `?checkpoint_id=${encodeURIComponent(checkpointId)}` : ''
    return request(`/classes/${classId}/dashboard${query}`, { token, signal })
  },
  metrics(token, classId, signal) {
    return request(`/classes/${classId}/metrics`, { token, signal })
  },
  exportCsvUrl(classId) {
    return `${API_ROOT}/classes/${classId}/report.csv`
  },
  exportPdfUrl(classId) {
    return `${API_ROOT}/classes/${classId}/report.pdf`
  },
  askTeacher(token, question, classroomId) {
    return request('/assistant/query', { method: 'POST', token, body: { question, classroom_id: classroomId || undefined } })
  },
  async joinStudent(body) {
    const data = await request('/student/join', { method: 'POST', body })
    sessionStorage.setItem(sessionKey('student'), 'cookie-session')
    if (data?.csrf_token) {
      sessionStorage.setItem('classpulse_student_csrf', data.csrf_token)
    }
    return data
  },
  logoutStudent() {
    clearToken('student')
    sessionStorage.removeItem('classpulse_csrf')
  },
  currentCheckpoint(token, signal) {
    return request('/student/current-checkpoint', { token, signal })
  },
  transcribe(token, audio, language, signal) {
    const body = new FormData()
    body.append('audio', audio, 'answer.webm')
    body.append('language', language)
    return request('/voice/transcribe', { method: 'POST', token, body, signal })
  },
  submitStudentResponse(token, body) {
    return request('/student/responses', { method: 'POST', token, body })
  },
  editResponse(token, responseId, body) {
    return request(`/responses/${responseId}`, { method: 'PATCH', token, body })
  },
  deleteResponse(token, responseId) {
    return request(`/responses/${responseId}`, { method: 'DELETE', token })
  },
  overrideAssessment(token, responseId, body) {
    return request(`/responses/${responseId}/assessment`, { method: 'PATCH', token, body })
  },
  getTeachback(misconceptionKey) {
    return request(`/teachback/${encodeURIComponent(misconceptionKey)}`)
  },
  queryTeachback(topic, misconception) {
    const params = new URLSearchParams()
    if (topic) params.set('topic', topic)
    if (misconception) params.set('misconception', misconception)
    return request(`/teachback?${params.toString()}`)
  },
  submitTeachback(token, responseId, body) {
    return request(`/student/responses/${responseId}/teachback`, { method: 'POST', token, body })
  },
  seedDemo(token) {
    return request('/demo/seed', { method: 'POST', token })
  },
}
