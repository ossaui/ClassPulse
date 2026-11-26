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
  const [teacherReady, setTeacherReady] = useState(() => hasSession('teacher'))
  const [studentReady, setStudentReady] = useState(() => hasSession('student'))

  // Data States
  const [classes, setClasses] = useState([])
  const [selectedClassId, setSelectedClassId] = useState('')
  const [dashboard, setDashboard] = useState(null)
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
      if (targetId) {
        const dash = await api.dashboard(token, targetId)
        setDashboard(dash)
      } else {
        setDashboard(null)
      }
    } catch (err) {
      setError(err.message || 'Failed to fetch classroom data.')
    } finally {
      setLoading(false)
    }
  }, [token, selectedClassId])

  useEffect(() => {
    if (teacherReady && view === 'teacher') {
      refreshData()
    }
  }, [teacherReady, view])

  async function handleClassChange(newClassId) {
    setSelectedClassId(newClassId)
    setLoading(true)
    try {
      const dash = await api.dashboard(token, newClassId)
      setDashboard(dash)
    } catch (err) {
      setError(err.message || 'Could not load class dashboard.')
    } finally {
      setLoading(false)
    }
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
    await refreshData(classId)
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
  }

  function handleLeaveStudent() {
    clearToken('student')
    setStudentReady(false)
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
      <AuthScreen
        api={api}
        onComplete={() => {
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
          user={{ name: 'Ambar Naik', role: 'Teacher', email: 'teacher@school.edu' }}
          onOpenAssistant={() => setAssistantOpen(true)}
        />

        {currentTab === 'dashboard' && (
          <TeacherDashboard
            classes={classes}
            selectedClassId={selectedClassId}
            onSelectClass={handleClassChange}
            dashboard={dashboard}
            loading={loading}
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
          <CheckpointsView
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
          <ResponsesView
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
