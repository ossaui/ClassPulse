import { LABELS } from './data.js'

const UNKNOWN = /\b(i\s*(do not|don't|dont)\s*know|not sure|no idea|can'?t understand|samajh nahi|nahi pata|malum nahi|mahiti nahi)\b/i
const SEPARATE_ADDITION = /(?:add|jod|plus).{0,45}(?:numerator|top\s*(?:number|numbers)?|upar(?:\s+wale)?).{0,45}(?:denominator|bottom\s*(?:number|numbers)?|neeche|niche)|(?:numerator|top\s*(?:number|numbers)?|upar(?:\s+wale)?).{0,45}(?:and|aur|separately|alag).{0,45}(?:denominator|bottom\s*(?:number|numbers)?|neeche|niche).{0,45}(?:add|jod|plus)|(?:numerator|denominator|top\s*(?:number|numbers)?|bottom\s*(?:number|numbers)?|upar(?:\s+wale)?|neeche|niche).{0,45}(?:separately|alag\s+alag)|\b(?:2\s*(?:over|\/|by)\s*5|two\s+over\s+five)\b/i
const EQUAL_PARTS = /equal(?:[-\s]?sized)?\s*(?:part|piece|slice)?|same\s*(?:size|part|piece|unit)|different\s*(?:size|part|piece)|parts?\s*(?:are\s*)?(?:equal|same)|piece(?:s)?\s*(?:ka|ke)?\s*(?:size|aakar)\s*(?:alag|different|barabar|same)|(?:barabar|same)\s*(?:size|aakar|tukde|pieces)|alag\s*(?:size|aakar|tukde|pieces)|same\s+kind\s+of\s+part|matching\s*(?:part|piece)|fraction\s+units?\s+(?:equal|same)/i
const COMMON_DENOMINATOR = /common\s+denominator|denominator\s*(?:should\s*)?(?:be|is|ko)?\s*(?:the\s*)?(?:same|equal|match)|bottom\s+number\s+(?:same|match)|(?:denominator|bottom\s+number)\s+(?:same|barabar|ek\s+sa|match)|\b(?:lcm|sixths?)\b|denominator\s+same|denominator\s+barabar/i
const WHY_SIGNAL = /because|so\s+(?:that|we)|therefore|isliye|kyunki|taaki|so\s+we|before\s+(?:we\s+)?(?:add|combine)|then\s+(?:we\s+)?(?:add|combine)|cannot\s+(?:add|combine)|can'?t\s+(?:add|combine)/i

export function assessAnswer(rawText) {
  const text = rawText.trim().replace(/\s+/g, ' ')
  if (!text) return { kind: 'clarify', message: 'Please share an answer by speaking or typing.' }
  if (UNKNOWN.test(text)) {
    return {
      kind: 'idk',
      label: null,
      needsTeacherHelp: true,
      message: "That's okay. Let's work through it together.",
      misconception: null,
    }
  }
  // A direct incorrect operation takes priority over otherwise familiar words.
  if (SEPARATE_ADDITION.test(text)) {
    return {
      kind: 'assessed',
      label: LABELS.MISUNDERSTOOD,
      needsTeacherHelp: false,
      misconception: 'Adds numerators and denominators separately (for example, 1/2 + 1/3 = 2/5).',
      message: "Let's look at this together.",
    }
  }
  const explainsEqualParts = EQUAL_PARTS.test(text)
  const knowsProcedure = COMMON_DENOMINATOR.test(text)
  if (explainsEqualParts && (WHY_SIGNAL.test(text) || text.split(' ').length >= 6 || /pieces?\s+ka\s+size\s+alag/i.test(text))) {
    return {
      kind: 'assessed',
      label: LABELS.UNDERSTOOD,
      needsTeacherHelp: false,
      misconception: null,
      message: 'Great explanation! You understood why the pieces must be equal in size.',
    }
  }
  if (knowsProcedure || explainsEqualParts) {
    return {
      kind: 'assessed',
      label: LABELS.PARTLY,
      needsTeacherHelp: false,
      misconception: null,
      message: 'Good start. Can you explain why the pieces need to match?',
    }
  }
  return {
    kind: 'clarify',
    message: 'Could you say a little more about the size of the pieces or why the denominators need to match?',
  }
}

export function parseTeacherCommand(command) {
  const text = command.trim().toLowerCase()
  if (!text) return { kind: 'empty', message: 'Ask about confusion, help, or partial understanding.' }
  if (/confused|confusion|misunderstood|not understand/.test(text)) return { kind: 'label', label: LABELS.MISUNDERSTOOD, noun: 'confused' }
  if (/need(?:s)?\s+(?:teacher\s+)?help|teacher\s+help|help\??$|who.*help/.test(text)) return { kind: 'help', noun: 'needing teacher help' }
  if (/partly|partial|somewhat|sort of understand/.test(text)) return { kind: 'label', label: LABELS.PARTLY, noun: 'partly understanding' }
  return { kind: 'unclear', message: "I didn't catch that. Please ask again." }
}

export function getFilterResults(students, parsed) {
  if (parsed.kind === 'label') return students.filter((student) => student.label === parsed.label)
  if (parsed.kind === 'help') return students.filter((student) => student.needsTeacherHelp)
  return []
}
