import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemoStudents, createInitialState, getStats, LABELS } from './data.js'

test('demo roster has the required distribution and independent help flags', () => {
  const students = createDemoStudents()
  const stats = getStats(students)
  assert.equal(students.length, 40)
  assert.deepEqual(stats, {
    classSize: 40, responses: 36, understood: 18, partly: 7, misunderstood: 11, help: 4,
  })
  assert.equal(students.filter((student) => student.label === LABELS.MISUNDERSTOOD && student.misconception).length, 11)
})

test('initial state used by Reset Demo Data restores the untouched checkpoint and records', () => {
  const resetState = createInitialState()
  assert.equal(resetState.checkpointStarted, false)
  assert.equal(resetState.classCode, '')
  assert.equal(resetState.selectedStudentId, 'student-26')
  assert.equal(resetState.students.find((student) => student.id === 'student-26').label, LABELS.MISUNDERSTOOD)
  assert.equal(getStats(resetState.students).help, 4)
})
