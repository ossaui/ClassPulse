import React, { useCallback, useEffect, useState } from 'react'
import { api, clearToken, getToken, hasSession } from './api.js'
import { Sidebar } from './components/Sidebar.jsx'
import { Topbar } from './components/Topbar.jsx'
import { TeacherDashboard } from './components/TeacherDashboard.jsx'
import { ClassroomsView } from './components/ClassroomsView.jsx'
import { TopicsView } from './components/TopicsView.jsx'
import { CheckpointsView } from './components/CheckpointsView.jsx'
import { ResponsesView } from './components/ResponsesView.jsx'
import { AskClassPulseDrawer } from './components/AskClassPulseDrawer.jsx'
import { SettingsView } from './components/SettingsView.jsx'
import { GuideView } from './components/GuideView.jsx'
import { StudentVoiceView } from './components/StudentVoiceView.jsx'
import { StudentJoinView } from './components/StudentJoinView.jsx'
import { AuthScreen } from './components/AuthScreen.jsx'

export default function App() {
  const [view, setView] = useState('teacher') // 'teacher' | 'student'
  const [currentTab, setCurrentTab] = useState('dashboard') // 'dashboard' | 'classrooms' | 'topics' | 'checkpoints' | 'responses' | 'settings'
  const [assistantOpen, setAssistantOpen] = useState(false)

  // Auth States
  const [teacherNotice, setTeacherNotice] = useState('')
  const [teacherReady, setTeacherReady] = useState(() => hasSession('teacher'))
  const [studentReady, setStudentReady] = useState(() => hasSession('student'))

  // Data States
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [checkpointId, setCheckpointId] = useState('')
  const [snapshot, setSnapshot] = useState(null)
  const [revision, refreshDashboard] = React.useReducer((value) => value + 1, 0)
  const scope = selectedClassId + ':' + checkpointId
  const dashboard = snapshot?.scope === scope ? snapshot.data : null
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const token = getToken('teacher')

  const refreshData = useCallback(async (preferredClassId) => {
    if (!hasSession('teacher')) return
    setLoading(true)
    setError('')
    try {
      const cls = await api.listClasses(token)
      setClasses(cls)
      const targetId = preferredClassId || (cls.some((c) => c.id === selectedClassId) ? selectedClassId : cls[0]?.id || '')
      setSelectedClassId(targetId)
      if (targetId !== selectedClassId) setCheckpointId('')
      refreshDashboard()
    } catch (err) {
      if (err.status === 401 || err.message === 'Teacher access is required.') {
        handleLogoutTeacher()
        setTeacherNotice('Sign in with your original teacher account, then choose the classroom and checkpoint on Dashboard. Open Responses to find the submitted answer.')
      } else {
        setError(err.message || 'Failed to fetch classroom data.')
      }
    } finally {
      setLoading(false)
    }
  }, [token, selectedClassId])

  useEffect(() => {
    if (teacherReady && view === 'teacher') {
      refreshData()
    }
  }, [teacherReady, view])

  useEffect(() => {
    if (!teacherReady || view !== 'teacher' || !selectedClassId) return
    const controller = new AbortController()
    let inFlight = false

    async function refresh() {
      if (inFlight || controller.signal.aborted) return
      inFlight = true
      try {
        const data = await api.dashboard(token, selectedClassId, controller.signal, checkpointId)
        if (!controller.signal.aborted) {
          setSnapshot({ scope, data })
          setError('')
        }
      } catch {
        if (!controller.signal.aborted) setError('Results could not refresh. Retrying shortly.')
      } finally {
        inFlight = false
      }
    }

    refresh()
    const timer = window.setInterval(refresh, 5000)
    window.addEventListener('focus', refresh)
    return () => {
      controller.abort()
      window.clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [teacherReady, view, token, selectedClassId, checkpointId, scope, revision])

  function handleClassChange(newClassId) {
    setSelectedClassId(newClassId)
    setCheckpointId('')
  }

  // Teacher Actions
  async function handleCreateClass(payload) {
    const res = await api.createClass(token, payload)
    await refreshData(res.id)
    return res
  }

  async function handleRotateCode(classId) {
    await api.rotateClassCode(token, classId)
    await refreshData(classId)
  }

  async function handleDeleteClass(classId) {
    await api.deleteClass(token, classId)
    await refreshData()
  }

  async function handleCreateCheckpoint(classId, payload) {
    const res = await api.createCheckpoint(token, classId, payload)
    setSelectedClassId(classId)
    setCheckpointId(res.id)
    setCurrentTab('dashboard')
    return res
  }

  async function handleGenerateVoiceCheckpoint(classId, teacherPrompt, lang) {
    return api.generateVoiceCheckpoint(token, classId, { teacher_prompt: teacherPrompt, language: lang })
  }

  async function handleCloseCheckpoint(checkpointId) {
    await api.closeCheckpoint(token, checkpointId)
    await refreshData(selectedClassId)
  }

  async function handleOverrideAssessment(responseId, payload) {
    await api.overrideAssessment(token, responseId, payload)
    await refreshData(selectedClassId)
  }

  async function handleSeedDemo() {
    setLoading(true)
    try {
      const res = await api.seedDemo(token)
      await refreshData(res.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleExportCsv(classId) {
    window.open(api.exportCsvUrl(classId), '_blank')
  }

  function handleExportPdf(classId) {
    window.open(api.exportPdfUrl(classId), '_blank')
  }

  function handleLogoutTeacher() {
    clearToken('teacher')
    setTeacherReady(false)
    setSnapshot(null)
    setSelectedClassId('')
    setCheckpointId('')
  }

  function handleLeaveStudent() {
    clearToken('student')
    setStudentReady(false)
    setCurrentTab('dashboard')
    if (!teacherReady) setTeacherNotice('Sign in with the teacher account that created the checkpoint. Choose the classroom and checkpoint, then open Responses.')
    setView('teacher')
  }

  // 1. Student View Branch
  if (view === 'student') {
    if (!studentReady) {
      return (
        <StudentJoinView
          api={api}
          onJoined={() => setStudentReady(true)}
          onSwitchToTeacher={() => setView('teacher')}
        />
      )
    }
    return (
      <StudentVoiceView
        token={getToken('student')}
        api={api}
        onLeave={handleLeaveStudent}
      />
    )
  }

  // 2. Teacher View Branch - Not Logged In
  if (!teacherReady) {
    return (
      <AuthScreen notice={teacherNotice} onStudentView={() => setView('student')}
        api={api}
        onComplete={() => {
          setTeacherNotice('')
          setTeacherReady(true)
        }}
      />
    )
  }

  // 3. Teacher View Branch - Main Dashboard & Tabs
  return (
    <div className="app-layout">
      <Sidebar
        currentTab={currentTab}
        onSelectTab={(tab) => {
          if (tab === 'assistant') {
            setAssistantOpen(true)
          } else {
            setCurrentTab(tab)
          }
        }}
        onStudentView={() => setView('student')}
        onLogout={handleLogoutTeacher}
      />

      <div className="main-content">
        <Topbar
          onOpenAssistant={() => setAssistantOpen(true)}
        />

        {currentTab === 'dashboard' && (
          <TeacherDashboard
            classes={classes}
            selectedClassId={selectedClassId}
            onSelectClass={handleClassChange}
            checkpointId={checkpointId}
            onSelectCheckpoint={setCheckpointId}
            checkpointOptions={snapshot?.data.class_id === selectedClassId ? snapshot.data.checkpoints : []}
            dashboard={dashboard}
            loading={loading || Boolean(selectedClassId && !dashboard)}
            error={error}
            onNavigate={(tab) => setCurrentTab(tab)}
            onOpenVoiceCheckpoint={() => setCurrentTab('checkpoints')}
            onCloseCheckpoint={handleCloseCheckpoint}
            onExportCsv={handleExportCsv}
            onExportPdf={handleExportPdf}
            onSelectStudent={() => setCurrentTab('responses')}
            onSeedDemo={handleSeedDemo}
          />
        )}

        {currentTab === 'classrooms' && (
          <ClassroomsView
            classes={classes}
            onCreateClass={handleCreateClass}
            onRotateCode={handleRotateCode}
            onDeleteClass={handleDeleteClass}
            busy={loading}
          />
        )}

        {currentTab === 'topics' && (
          <TopicsView classes={classes} />
        )}

        {currentTab === 'checkpoints' && (
          <CheckpointsView key={selectedClassId}
            classes={classes}
            selectedClassId={selectedClassId}
            checkpoints={dashboard?.checkpoints || []}
            onCreateCheckpoint={handleCreateCheckpoint}
            onGenerateVoiceCheckpoint={handleGenerateVoiceCheckpoint}
            onCloseCheckpoint={handleCloseCheckpoint}
            busy={loading}
          />
        )}

        {currentTab === 'responses' && (
          <ResponsesView key={scope + (dashboard?.checkpoint_id || '')}
            classes={classes}
            selectedClassId={selectedClassId}
            dashboard={dashboard}
            onOverrideAssessment={handleOverrideAssessment}
            onExportCsv={handleExportCsv}
            onExportPdf={handleExportPdf}
            onCloseCheckpoint={handleCloseCheckpoint}
            onNavigate={(tab) => setCurrentTab(tab)}
          />
        )}

        {currentTab === 'guide' && (
          <GuideView
            onNavigate={(tab) => setCurrentTab(tab)}
            onOpenStudentView={() => setView('student')}
            onOpenAssistant={() => setAssistantOpen(true)}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsView
            classes={classes}
            onDeleteClass={handleDeleteClass}
          />
        )}
      </div>

      {/* Ask ClassPulse Modal / Drawer */}
      <AskClassPulseDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        classes={classes}
        onAsk={(q, cid) => api.askTeacher(token, q, cid)}
      />
    </div>
  )
}
