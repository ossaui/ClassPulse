export const LABELS = Object.freeze({
  UNDERSTOOD: 'Understood',
  PARTLY: 'Partly Understood',
  MISUNDERSTOOD: 'Misunderstood',
})

export const DEFAULT_CHECKPOINT_TEXT =
  'Ask students why we need a common denominator when adding fractions.'

export const FRACTION_OBJECTIVE =
  'Fraction parts must be equal-sized before adding.'

export const FRACTION_QUESTION = "Why can't we directly add one-half and one-third?"

const roster = [
  ['Aarav', 'Sharma'], ['Aditi', 'Nair'], ['Advait', 'Patil'], ['Ananya', 'Kulkarni'],
  ['Arjun', 'Rao'], ['Diya', 'Deshmukh'], ['Farhan', 'Khan'], ['Gauri', 'Joshi'],
  ['Ishaan', 'Verma'], ['Isha', 'Shetty'], ['Kabir', 'Singh'], ['Kavya', 'More'],
  ['Krishna', 'Naik'], ['Meera', 'Pillai'], ['Neel', 'Chavan'], ['Prisha', 'Borkar'],
  ['Rahul', 'Sawant'], ['Riya', 'Shinde'], ['Sahil', 'Pawar'], ['Sara', "D'Souza"],
  ['Shaurya', 'Jadhav'], ['Siya', 'Kulkarni'], ['Tanvi', 'Gaonkar'], ['Ved', 'Kamat'],
  ['Vihaan', 'Mishra'], ['Aanya', 'Bhosale'], ['Dev', 'Gawde'], ['Ira', 'Rane'],
  ['Manav', 'Parab'], ['Myra', 'Salgaonkar'], ['Nikhil', 'Kale'], ['Ovi', 'Naik'],
  ['Reyansh', 'Nadkarni'], ['Saanvi', 'Phadke'], ['Tara', 'Keni'], ['Yash', 'Bhat'],
  ['Zoya', 'Ansari'], ['Aman', 'Koli'], ['Bhavya', 'Pereira'], ['Chinmay', 'Lad'],
]

const understoodAnswers = [
  'One-half pieces and one-third pieces are different sizes, so we first make equal-sized parts before we add them.',
  'We cannot add directly because halves and thirds name unequal pieces of a whole. A common denominator makes the parts match.',
  'A half is a bigger piece than a third. We change both fractions into same-sized pieces, then adding has meaning.',
  'The denominator tells the size of each part. They must be the same size before we combine the numerators.',
  'Pehle pieces barabar size ke hone chahiye. Half aur third alag size hain, so common denominator helps.',
  'If the pizza pieces are cut differently, one piece is not equal to the other. We make equal parts first.',
  'We use a common denominator so both fractions talk about the same kind of part, not different-sized parts.',
  'Adding one half and one third directly would mix two piece sizes. Equal parts let us count them fairly.',
  'Halves are larger than thirds. Converting to sixths gives pieces of equal size that can be added.',
  'The top numbers can only be added after the bottom numbers show equal-sized pieces.',
  'Because the whole is divided in different ways, the parts do not match. A common denominator makes matching parts.',
  'One out of two and one out of three are not the same unit. We need a shared unit such as sixths.',
  'We make equivalent fractions first because both need equal parts of the same whole.',
  'The denominators describe piece size. Equal denominators mean we are adding equal-sized fraction pieces.',
  'Pieces ka size alag hai, isliye directly add nahi kar sakte. Same denominator se equal pieces milte hain.',
  'A half and a third are different portions. We rewrite them with the same denominator before combining.',
  'Common denominators make the fraction units equal; then the numerator counts those equal units.',
  'We need matching-sized pieces, just like counting only identical slices together.',
]

const partlyAnswers = [
  'We need a common denominator before adding fractions.',
  'The denominators should be the same first, then we can add.',
  'Common denominator is needed, but I am not sure why.',
  'Pehle denominator same karna hota hai, then add karte hain.',
  'We change both fractions to sixths before addition.',
  'I know we cannot add until the bottom number matches.',
  'The rule says to find LCM and make a common denominator.',
]

// Each response below deliberately contains the numerator/denominator-added-separately misconception.
const misunderstoodAnswers = [
  'We add the numerators and add the denominators too: 1 plus 1 over 2 plus 3 makes 2 over 5.',
  'I think one-half plus one-third is two-fifths because both the top and bottom numbers get added.',
  'Numerator ko numerator se aur denominator ko denominator se add karte hain, so it is 2/5.',
  'Add the top numbers to get 2 and the bottom numbers to get 5, which gives 2/5.',
  'Half plus third means 1+1 on top and 2+3 below, so the answer is 2/5.',
  'We can directly add numerator and denominator separately: 1/2 + 1/3 = 2/5.',
  'Upar wale numbers add and neeche wale numbers add, therefore 2/5.',
  'I would add both numerators together and both denominators together for 2/5.',
  'The rule is add the numerator, then add the denominator, so 1/2 and 1/3 becomes 2/5.',
  'We get two over five by adding 1 and 1, then 2 and 3 separately.',
  'Dono fractions mein top numbers jodte hain and bottom numbers jodte hain, giving 2/5.',
]

function createRecord(index, name, status, answer, needsTeacherHelp = false) {
  return {
    id: `student-${String(index + 1).padStart(2, '0')}`,
    name: `${name[0]} ${name[1]}`,
    roll: index + 1,
    label: status,
    answer,
    attempt1: answer ? { text: answer, label: status, at: 'Demo response' } : null,
    attempt2: null,
    needsTeacherHelp,
    misconception: status === LABELS.MISUNDERSTOOD
      ? 'Adds numerators and denominators separately (for example, 1/2 + 1/3 = 2/5).'
      : null,
    clarificationNeeded: false,
  }
}

export function createDemoStudents() {
  return roster.map((name, index) => {
    if (index < 18) return createRecord(index, name, LABELS.UNDERSTOOD, understoodAnswers[index])
    if (index < 25) return createRecord(index, name, LABELS.PARTLY, partlyAnswers[index - 18], index === 19)
    if (index < 36) return createRecord(index, name, LABELS.MISUNDERSTOOD, misunderstoodAnswers[index - 25], [26, 29, 33].includes(index))
    return createRecord(index, name, null, '', false)
  })
}

export function buildCheckpoint(prompt) {
  const cleanPrompt = prompt.trim()
  const fractionLike = /fraction|denominator|half|third/i.test(cleanPrompt)
  if (fractionLike) {
    return { objective: FRACTION_OBJECTIVE, question: FRACTION_QUESTION }
  }
  const questionStem = cleanPrompt
    .replace(/^ask students\s+(why|how|what|whether)\s*/i, '')
    .replace(/[.?!]+$/, '')
  return {
    objective: 'Students explain the central idea in their own words, using examples when helpful.',
    question: questionStem ? `Can you explain: ${questionStem}?` : 'What is the main idea you learned today?',
  }
}

export function createInitialState() {
  const checkpoint = buildCheckpoint(DEFAULT_CHECKPOINT_TEXT)
  return {
    version: 1,
    checkpointStarted: false,
    classCode: '',
    checkpointText: DEFAULT_CHECKPOINT_TEXT,
    ...checkpoint,
    students: createDemoStudents(),
    selectedStudentId: 'student-26',
  }
}

export function getStats(students) {
  return students.reduce((stats, student) => {
    if (student.label === LABELS.UNDERSTOOD) stats.understood += 1
    if (student.label === LABELS.PARTLY) stats.partly += 1
    if (student.label === LABELS.MISUNDERSTOOD) stats.misunderstood += 1
    if (student.label) stats.responses += 1
    if (student.needsTeacherHelp) stats.help += 1
    return stats
  }, { classSize: students.length, responses: 0, understood: 0, partly: 0, misunderstood: 0, help: 0 })
}

export function getConceptSummary(students) {
  const stats = getStats(students)
  if (stats.responses === 0) return 'No responses yet. Invite students to share a voice or typed answer.'
  const notes = []
  if (stats.understood) notes.push(`${stats.understood} students connect common denominators with equal-sized parts`)
  if (stats.partly) notes.push(`${stats.partly} know the step but may need the reason`)
  if (stats.misunderstood) notes.push(`${stats.misunderstood} are adding numerators and denominators separately`)
  if (stats.help) notes.push(`${stats.help} have a separate teacher-help flag`)
  return `${notes.join('; ')}.`
}

export function makeClassCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const bytes = new Uint32Array(6)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * alphabet.length)
  return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('')
}
