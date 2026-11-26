import React, { useState } from 'react'

export function GuideView({ onNavigate, onOpenStudentView, onOpenAssistant }) {
  const [activeTab, setActiveTab] = useState('why') // 'why' | 'walkthrough' | 'tips' | 'simulation'
  const [activeSimulationStep, setActiveSimulationStep] = useState(1)
  const [expandedTip, setExpandedTip] = useState(null)
  const [isSpeakingGuide, setIsSpeakingGuide] = useState(false)

  // Voice-Guided Onboarding TTS using standard Web Speech Synthesis
  function handleToggleVoiceGuide(textToRead) {
    if (!('speechSynthesis' in window)) {
      alert('Speech synthesis is not supported on this browser.')
      return
    }

    if (isSpeakingGuide) {
      window.speechSynthesis.cancel()
      setIsSpeakingGuide(false)
      return
    }

    window.speechSynthesis.cancel()
    const text = textToRead || 
      "Welcome to ClassPulse. ClassPulse is designed to support teachers by detecting hidden misconceptions across your entire class simultaneously, without adding grading workload or replacing your professional judgment. Choose from the four tabs above: Why ClassPulse, How to Use It, Best Practices, or the 40-student classroom simulation."
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.95
    utterance.pitch = 1.0
    utterance.onend = () => setIsSpeakingGuide(false)
    utterance.onerror = () => setIsSpeakingGuide(false)
    
    setIsSpeakingGuide(true)
    window.speechSynthesis.speak(utterance)
  }

  // 1. Comparison Matrix Data (7 dimensions requested by user)
  const comparisonItems = [
    {
      dimension: 'Classroom Questioning',
      traditional: 'Individual questioning: Teacher asks 2-3 vocal students while remaining 37 students stay passive.',
      classpulse: 'Simultaneous voice assessment: All 40 students articulate their understanding in 60 seconds.',
      icon: '💬',
    },
    {
      dimension: 'Gauging Understanding',
      traditional: 'Raised hands / head nods: "Samajh aaya?" results in universal nods, masking real confusion.',
      classpulse: 'Individual understanding detection: Catches shy and hesitant students privately without public embarrassment.',
      icon: '🙋',
    },
    {
      dimension: 'Diagnostic Speed',
      traditional: 'Written tests & pop quizzes: Correction takes days or weeks; syllabus has already moved forward.',
      classpulse: 'Immediate conceptual feedback: Real-time pulse with misconception clustering before you leave class.',
      icon: '⚡',
    },
    {
      dimension: 'Language & Articulation',
      traditional: 'English spelling barriers: Students struggle to write technical terms on paper despite knowing concepts.',
      classpulse: 'Multilingual voice recognition: Speak freely in English, Hindi, Marathi, or Konkani naturally.',
      icon: '🗣️',
    },
    {
      dimension: 'Evaluation Method',
      traditional: 'Manual grading: Teacher spends hours grading stacks of papers; focus is on marks and right/wrong.',
      classpulse: 'AI-assisted misconception detection: Teacher reviews grouped conceptual gaps with zero manual marks entry.',
      icon: '🔍',
    },
    {
      dimension: 'Learning Remediation',
      traditional: 'Delayed intervention: Gaps discovered only after terminal exams when it is too late to fix them.',
      classpulse: 'Immediate corrective learning: 2-minute Teach-Back loop with visual analogies right inside the lesson.',
      icon: '🔄',
    },
    {
      dimension: 'Teacher Workload',
      traditional: 'Additional burden: Drafting rubric sheets, carrying papers home, manual record keeping.',
      classpulse: 'Simplified voice workflow: Speak your prompt in 20s, export CSV/PDF, ask hands-free voice questions.',
      icon: '✨',
    },
  ]

  // 2. Interactive Walkthrough Steps
  const walkthroughSteps = [
    {
      step: '01',
      title: 'Create Classroom & Pseudonyms',
      subtitle: 'Voice or 1-Click Roster Setup',
      desc: 'Set up your class (e.g. Class 8 - Science) using simple pseudonyms (S01, S02, or Blue Kite). No student phone numbers, email addresses, or personal data required.',
      actionText: 'Go to Classrooms',
      actionTab: 'classrooms',
      tag: '1 Min Setup',
      color: 'blue',
      badge: 'Privacy-First',
    },
    {
      step: '02',
      title: 'Generate Conceptual Checkpoint',
      subtitle: 'Teacher Speaks Teaching Objective',
      desc: 'Speak what you just taught (e.g. "Why plants need sunlight for photosynthesis"). The AI drafts a reasoning-based question, expected concepts, and common misconceptions for your review.',
      actionText: 'Create Checkpoint',
      actionTab: 'checkpoints',
      tag: 'Teacher Voice',
      color: 'green',
      badge: 'Zero Typing',
    },
    {
      step: '03',
      title: 'Collect Spoken Explanations',
      subtitle: 'Students Speak in Browser (Zero Audio Saved)',
      desc: 'Students join via a 6-letter class code. The question is read aloud in browser. Students tap the microphone and explain their reasoning in English, Hindi, Marathi, or Konkani.',
      actionText: 'Try Student Voice Flow',
      customAction: () => onOpenStudentView(),
      tag: 'Student Voice',
      color: 'orange',
      badge: 'Zero Audio Stored',
    },
    {
      step: '04',
      title: 'Identify Misconceptions & Struggling Students',
      subtitle: 'Real-Time Concept Coverage Pulse',
      desc: 'Review live categorized signals: Understood (green), Partly Understood (amber), Needs Support (red). View grouped misconceptions across the class in seconds.',
      actionText: 'View Responses & Pulse',
      actionTab: 'responses',
      tag: 'Diagnostics',
      color: 'purple',
      badge: 'No Marks/Scores',
    },
    {
      step: '05',
      title: 'Deliver Targeted Corrective Explanations',
      subtitle: 'Interactive Teach-Back Remediation',
      desc: 'Students with misconceptions receive an immediate 2-minute visual analogy (e.g. pizza slices for fractions, solar panels for photosynthesis) and submit a second attempt.',
      actionText: 'Ask ClassPulse (Voice Assistant)',
      customAction: () => onOpenAssistant(),
      tag: 'Remediation',
      color: 'cyan',
      badge: 'Formative Loop',
    },
    {
      step: '06',
      title: 'Conduct Follow-Up to Measure Growth',
      subtitle: 'Compare Understanding Pre & Post Teaching',
      desc: 'Verify if the misconception was resolved. Download an anonymized PDF/CSV summary for department records or ask ClassPulse: "Did Class 8 improve today?"',
      actionText: 'Explore Dashboard',
      actionTab: 'dashboard',
      tag: 'Verification',
      color: 'green',
      badge: 'Learning Growth',
    },
  ]

  // 3. Best Practice Recommendations
  const bestPractices = [
    {
      id: 'short-checkpoints',
      title: 'Conduct short voice checkpoints after core concepts',
      summary: 'Run a 2-minute voice check right after introducing a core topic, rather than waiting for the chapter end.',
      detail: 'Formative checkpoints work best when fresh in memory. Running a 2-minute check at the 35th minute of a 45-minute period leaves time to clarify any wide confusion before the bell.',
      tag: 'Timing',
    },
    {
      id: 'reasoning-questions',
      title: 'Ask reasoning-based questions instead of memorisation',
      summary: 'Prompt with "Why" and "How" instead of "What is the definition of..."',
      detail: 'Ask "Why do we need a common denominator before adding fractions?" instead of "What is a fraction?". Reasoning forces students to reveal their mental model rather than reciting memorised textbook lines.',
      tag: 'Pedagogy',
    },
    {
      id: 'natural-multilingual',
      title: 'Encourage students to speak naturally in their mother tongue',
      summary: 'Let students speak in Hindi, Marathi, Konkani, or Hinglish without worrying about language selection.',
      detail: 'ClassPulse speech models transcribe natural regional accents and code-switching automatically. Assessing conceptual understanding must never be gated by English vocabulary limitations.',
      tag: 'Inclusivity',
    },
    {
      id: 'misconception-patterns',
      title: 'Use misconception patterns to decide tomorrow’s starter',
      summary: 'Focus re-teaching on the top cluster rather than re-explaining the entire lesson from scratch.',
      detail: 'If 18 out of 40 students believe plants get their food from soil instead of making glucose via sunlight, you only need a 3-minute clarification on chloroplasts rather than repeating the whole hour.',
      tag: 'Efficiency',
    },
    {
      id: 'track-concepts-not-marks',
      title: 'Track conceptual coverage signals rather than numerical marks',
      summary: 'Keep assessment low-stakes to eliminate fear of failure and peer comparison.',
      detail: 'ClassPulse intentionally uses "Understood", "Partly Understood", and "Needs Support" badges instead of marks out of 10. This eliminates student anxiety and maintains an honest diagnostic environment.',
      tag: 'Safety',
    },
    {
      id: 'review-ai-assessment',
      title: 'Review uncertain AI assessments using teacher overrides',
      summary: 'ClassPulse empowers teacher judgment — you always have the final authority to override any assessment.',
      detail: 'If a student used non-standard dialect or local slang that the algorithm flagged as partial, you can click "Teacher Override" in Responses and mark it Understood with a single tap.',
      tag: 'Teacher Control',
    },
    {
      id: 'pre-post-comparison',
      title: 'Compare understanding before and after corrective teach-back',
      summary: 'Check Attempt 1 vs Attempt 2 to verify that the analogy resolved the confusion.',
      detail: 'The Teach-Back Loop records Attempt 2 responses side-by-side. Seeing students transition from "Adding tops and bottoms" to "Parts of different sizes must be converted to equal pieces" confirms real conceptual growth.',
      tag: 'Measurement',
    },
  ]

  // 4. Real Classroom Simulation Scenario (40 students Science Class)
  const simulationSteps = [
    {
      stepNumber: 1,
      title: 'The Silent Lecture (40 Students)',
      context: 'Class 8 Science · Topic: Photosynthesis and Plant Nutrition',
      teacherAction: 'Teacher finishes explaining sunlight absorption and asks: "Everyone clear on how plants get food?"',
      studentReaction: 'All 40 students nod their heads affirmatively. Zero questions asked.',
      hiddenTruth: 'Out of 40 students, 22 secretly believe plants absorb food directly through roots from the soil.',
    },
    {
      stepNumber: 2,
      title: 'The 60-Second Spoken Pulse',
      context: 'ClassPulse Checkpoint: "Why do plants need sunlight for photosynthesis?"',
      teacherAction: 'Teacher launches checkpoint on projector. Students speak into their mobile/tablet browser for 45s.',
      studentReaction: 'Students explain in English, Hindi, and Marathi in their own authentic words.',
      hiddenTruth: 'Real-time AI clustering detects: 18 Understood, 16 Needs Support (Root Food Misconception), 6 Partial.',
    },
    {
      stepNumber: 3,
      title: 'Instant Cluster Discovery (No Manual Grading)',
      context: 'Teacher Dashboard View',
      teacherAction: 'Teacher glances at phone/screen: Top Misconception is highlighted in amber: "Plants get food from soil; sunlight is just heat."',
      studentReaction: 'Individual pseudonyms (S04, S12, S19...) tagged without public embarrassment.',
      hiddenTruth: 'Teacher spent 0 minutes grading papers; entire class pattern is visible in 5 seconds.',
    },
    {
      stepNumber: 4,
      title: '2-Minute Targeted Correction & Growth',
      context: 'Teach-Back Loop & Analogy',
      teacherAction: 'Teacher uses 2-minute solar kitchen analogy: "Soil gives water and minerals like spices, but the stove and cooking happens in leaves via sunlight."',
      studentReaction: 'Affected students complete Attempt 2 re-explanation.',
      hiddenTruth: 'Follow-up pulse shows 36/40 Understood. Misconception resolved before moving to cellular respiration.',
    },
  ]

  return (
    <div className="page-body">
      {/* Top Header with Voice Guide Toggle */}
      <div className="page-header" style={{ marginBottom: '20px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h1 className="page-title">Why ClassPulse & How to Use It</h1>
            <span className="badge-pill good" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
              Teacher Guide & Impact
            </span>
          </div>
          <p className="page-subtitle">
            Understand how ClassPulse supports your teaching judgment, reveals hidden misconceptions, and saves hours of grading.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn-secondary ${isSpeakingGuide ? 'btn-speaking' : ''}`}
            onClick={() => handleToggleVoiceGuide()}
            title="Listen to voice-guided walkthrough"
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            </svg>
            <span>{isSpeakingGuide ? '⏹ Stop Voice Guide' : '🔊 Voice Walkthrough'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="guide-nav-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'why'}
          className={`guide-nav-btn ${activeTab === 'why' ? 'active' : ''}`}
          onClick={() => setActiveTab('why')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10"></line>
            <line x1="12" y1="20" x2="12" y2="4"></line>
            <line x1="6" y1="20" x2="6" y2="14"></line>
          </svg>
          <span>1. ClassPulse vs Traditional Methods</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'walkthrough'}
          className={`guide-nav-btn ${activeTab === 'walkthrough' ? 'active' : ''}`}
          onClick={() => setActiveTab('walkthrough')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 11 12 14 22 4"></polyline>
            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
          </svg>
          <span>2. Interactive Getting Started</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tips'}
          className={`guide-nav-btn ${activeTab === 'tips' ? 'active' : ''}`}
          onClick={() => setActiveTab('tips')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
          </svg>
          <span>3. Maximum Benefits & Tips</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'simulation'}
          className={`guide-nav-btn ${activeTab === 'simulation' ? 'active' : ''}`}
          onClick={() => setActiveTab('simulation')}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          <span>4. 40-Student Classroom Example</span>
        </button>
      </div>

      {/* SECTION 1: CLASSPULSE VS TRADITIONAL METHODS */}
      {activeTab === 'why' && (
        <div className="guide-tab-panel">
          {/* Guiding Philosophy Callout */}
          <div className="philosophy-callout">
            <div className="pc-icon">🛡️</div>
            <div className="pc-content">
              <h3>Supporting, Not Replacing, Teacher Professional Judgment</h3>
              <p>
                ClassPulse is built on a fundamental principle: <strong>AI should act as a pedagogical diagnostic lens, not an automated judge.</strong> ClassPulse never assigns grades, never ranks students, and never replaces your expertise. It simply gives you instant visibility into what 40 children are actually thinking, so you can teach with precision.
              </p>
            </div>
          </div>

          {/* 7-Point Comparison Table Cards */}
          <div className="comparison-cards-grid">
            {comparisonItems.map((item, idx) => (
              <div className="comp-card" key={idx}>
                <div className="comp-card-top">
                  <span className="comp-dimension-icon">{item.icon}</span>
                  <h4 className="comp-dimension-title">{item.dimension}</h4>
                </div>

                <div className="comp-sides">
                  <div className="comp-side-traditional">
                    <div className="side-badge bad">Traditional Approach</div>
                    <p>{item.traditional}</p>
                  </div>

                  <div className="comp-side-classpulse">
                    <div className="side-badge good">ClassPulse Advantage</div>
                    <p>{item.classpulse}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">
              <div>
                <span className="badge-pill good" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                  Hardware & Policy Solved
                </span>
                <h3 className="card-title" style={{ marginTop: '4px' }}>
                  No Student Phones Allowed? 4 Zero-CapEx Classroom Deployment Models
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  ClassPulse was engineered for real schools where students do not carry phones. You do not need 40 devices.
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginTop: '16px' }}>
              <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '20px' }}>🎤</span>
                  <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>1. Single-Device "Pass-the-Mic"</strong>
                </div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#16A34A', background: 'var(--soft-green)', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', marginBottom: '8px' }}>
                  Uses Teacher's Device Only
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  Teacher passes their own phone, tablet, or laptop to 6–8 rotational students. Because answers are spoken (15–20s each with no login), 8 students complete the check-in in under 2.5 minutes.
                </p>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '20px' }}>👥</span>
                  <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>2. Bench / Pod Kiosks</strong>
                </div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#2563EB', background: 'var(--tint-blue-bg)', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', marginBottom: '8px' }}>
                  3–4 Shared School Tablets
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  Divide the room into 4 pods. Each pod shares one school-owned tablet. Students take turns tapping the mic and entering their pseudonym (S01, S02...). Completed simultaneously in 3 minutes.
                </p>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '20px' }}>🖥️</span>
                  <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>3. Existing Computer Lab</strong>
                </div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#7C3AED', background: 'var(--tint-purple-bg)', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', marginBottom: '8px' }}>
                  Weekly 5-Min Lab Routine
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  During existing weekly IT/Computer lab periods, students open the ClassPulse web URL on lab PCs. In the first 5 minutes of class, all 40 students record their responses.
                </p>
              </div>

              <div style={{ background: '#F8FAFC', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)', padding: '18px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '20px' }}>🏠</span>
                  <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>4. Flipped Home Check-in</strong>
                </div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#D97706', background: 'var(--tint-orange-bg)', display: 'inline-block', padding: '2px 8px', borderRadius: '4px', marginBottom: '8px' }}>
                  Parent Device · Zero App Install
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: '1.45' }}>
                  Students access the web link on a parent's smartphone for 60 seconds in the evening. No app store installation, no sign-up; just enter the 6-letter class code.
                </p>
              </div>
            </div>

            <div style={{ marginTop: '16px', padding: '12px 16px', background: '#F0FDF4', border: '1px solid var(--soft-green-border)', borderRadius: 'var(--radius-md)', fontSize: '13px', color: '#166534', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>💡</span>
              <span>
                <strong>The Statistical Sampling Principle:</strong> Misconceptions in a classroom are clustered, not isolated. Testing a rotational sample of 6–8 students reveals the predominant confusion of the entire 40-student room with high statistical accuracy.
              </span>
            </div>
          </div>

          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">
              <h3 className="card-title">Key Teacher Benefits at a Glance</h3>
            </div>
            <div className="benefits-summary-grid">
              <div className="bs-item">
                <div className="bs-icon green">⏱️</div>
                <div>
                  <strong>Zero Take-Home Grading</strong>
                  <p>Misconceptions are grouped instantly; no manual marking of 40 papers at night.</p>
                </div>
              </div>
              <div className="bs-item">
                <div className="bs-icon blue">🎧</div>
                <div>
                  <strong>Voice-First Simplicity</strong>
                  <p>Create checkpoints and query classroom insights using natural speech.</p>
                </div>
              </div>
              <div className="bs-item">
                <div className="bs-icon purple">🌐</div>
                <div>
                  <strong>Inclusive of Regional Languages</strong>
                  <p>Students speak in English, Hindi, Marathi, or Konkani without typing fatigue.</p>
                </div>
              </div>
              <div className="bs-item">
                <div className="bs-icon orange">🔒</div>
                <div>
                  <strong>Children's Privacy Guaranteed</strong>
                  <p>Pseudonyms only; no personal data; zero raw audio stored on any server.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: INTERACTIVE GETTING STARTED WALKTHROUGH */}
      {activeTab === 'walkthrough' && (
        <div className="guide-tab-panel">
          <div className="guide-hero-banner">
            <div className="ghb-content">
              <h2>6-Step Workflow to Integrate into Your Routine</h2>
              <p>
                Designed to fit naturally into the last 5 minutes of your standard class period without altering your syllabus.
              </p>
            </div>
            <div className="ghb-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onNavigate('checkpoints')}
              >
                + Try Creating a Checkpoint
              </button>
            </div>
          </div>

          <div className="walkthrough-grid">
            {walkthroughSteps.map((st) => (
              <div className="walkthrough-card" key={st.step}>
                <div className="wt-card-top">
                  <span className="wt-step-num">{st.step}</span>
                  <span className={`wt-badge ${st.color}`}>{st.badge}</span>
                  <span className="wt-tag-pill">{st.tag}</span>
                </div>

                <div className="wt-card-body">
                  <h3 className="wt-title">{st.title}</h3>
                  <div className="wt-subtitle">{st.subtitle}</div>
                  <p className="wt-desc">{st.desc}</p>
                </div>

                <div className="wt-card-footer">
                  <button
                    type="button"
                    className="step-action-btn"
                    onClick={() => {
                      if (st.customAction) {
                        st.customAction()
                      } else if (st.actionTab) {
                        onNavigate(st.actionTab)
                      }
                    }}
                  >
                    <span>{st.actionText}</span>
                    <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: HOW TO GET MAXIMUM BENEFITS */}
      {activeTab === 'tips' && (
        <div className="guide-tab-panel">
          <div className="card" style={{ marginBottom: '20px' }}>
            <div className="card-header">
              <div>
                <h3 className="card-title">Practical Recommendations for Educators</h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  How to get the most diagnostic value out of ClassPulse with minimal effort.
                </p>
              </div>
            </div>

            <div className="best-practices-list">
              {bestPractices.map((bp) => {
                const isExpanded = expandedTip === bp.id
                return (
                  <div
                    key={bp.id}
                    className={`bp-item ${isExpanded ? 'expanded' : ''}`}
                    onClick={() => setExpandedTip(isExpanded ? null : bp.id)}
                  >
                    <div className="bp-header">
                      <div className="bp-title-wrap">
                        <span className="bp-tag">{bp.tag}</span>
                        <h4 className="bp-title">{bp.title}</h4>
                      </div>
                      <span className="bp-chevron">{isExpanded ? '▲' : '▼'}</span>
                    </div>

                    <p className="bp-summary">{bp.summary}</p>

                    {isExpanded && (
                      <div className="bp-detail">
                        <p>{bp.detail}</p>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 4: REAL CLASSROOM SIMULATION (40 STUDENTS) */}
      {activeTab === 'simulation' && (
        <div className="guide-tab-panel">
          <div className="card">
            <div className="card-header">
              <div>
                <span className="badge-pill good" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                  Interactive Case Study
                </span>
                <h2 className="card-title" style={{ marginTop: '6px' }}>
                  Science Classroom of 40 Students: Uncovering the Hidden Misconception
                </h2>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  See step-by-step how a teacher identifies and fixes a universal misconception without asking 40 students one by one.
                </p>
              </div>
            </div>

            {/* Stepper Tabs */}
            <div className="sim-stepper-nav">
              {simulationSteps.map((s) => (
                <button
                  key={s.stepNumber}
                  type="button"
                  className={`sim-step-btn ${activeSimulationStep === s.stepNumber ? 'active' : ''}`}
                  onClick={() => setActiveSimulationStep(s.stepNumber)}
                >
                  <span className="sim-step-dot">{s.stepNumber}</span>
                  <span>{s.title}</span>
                </button>
              ))}
            </div>

            {/* Active Simulation Content Card */}
            {(() => {
              const currentSim = simulationSteps.find((s) => s.stepNumber === activeSimulationStep)
              return (
                <div className="sim-content-box">
                  <div className="sim-meta-bar">
                    <span className="sim-context-tag">📌 {currentSim.context}</span>
                    <span className="sim-step-indicator">Stage {currentSim.stepNumber} of 4</span>
                  </div>

                  <div className="sim-two-col">
                    <div className="sim-col teacher">
                      <div className="sim-role-badge">👩‍🏫 Teacher's Action</div>
                      <p className="sim-action-text">{currentSim.teacherAction}</p>
                    </div>

                    <div className="sim-col students">
                      <div className="sim-role-badge">👥 Students' Reaction</div>
                      <p className="sim-action-text">{currentSim.studentReaction}</p>
                    </div>
                  </div>

                  <div className="sim-truth-banner">
                    <div className="stb-icon">💡</div>
                    <div>
                      <strong>What ClassPulse Discovered Behind the Surface:</strong>
                      <p>{currentSim.hiddenTruth}</p>
                    </div>
                  </div>

                  <div className="sim-nav-controls">
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={activeSimulationStep === 1}
                      onClick={() => setActiveSimulationStep((prev) => Math.max(1, prev - 1))}
                    >
                      ← Previous Stage
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        if (activeSimulationStep < 4) {
                          setActiveSimulationStep((prev) => prev + 1)
                        } else {
                          onNavigate('checkpoints')
                        }
                      }}
                    >
                      {activeSimulationStep < 4 ? 'Next Stage →' : 'Try in Real Checkpoint →'}
                    </button>
                  </div>
                </div>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
