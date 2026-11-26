import test from 'node:test'
import assert from 'node:assert/strict'
import { assessAnswer, parseTeacherCommand } from './assessment.js'
import { LABELS } from './data.js'

test('assesses meaning in English and Hinglish', () => {
  assert.equal(assessAnswer('Because the pieces are different sizes, we make equal pieces first.').label, LABELS.UNDERSTOOD)
  assert.equal(assessAnswer('Because pieces ka size alag hai, same denominator chahiye.').label, LABELS.UNDERSTOOD)
  assert.equal(assessAnswer('The denominator should be the same before adding.').label, LABELS.PARTLY)
})

test('recognises the specific numerator/denominator misconception and I do not know', () => {
  assert.equal(assessAnswer('Add the top and bottom numbers separately for 2/5.').label, LABELS.MISUNDERSTOOD)
  assert.equal(assessAnswer('Mujhe nahi pata.').kind, 'idk')
})

test('teacher command understands supported spoken intents', () => {
  assert.equal(parseTeacherCommand('Who is confused about fractions?').label, LABELS.MISUNDERSTOOD)
  assert.equal(parseTeacherCommand('Who needs help?').kind, 'help')
  assert.equal(parseTeacherCommand('Who partly understands?').label, LABELS.PARTLY)
})
