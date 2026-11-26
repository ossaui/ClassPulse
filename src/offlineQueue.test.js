import test from 'node:test'
import assert from 'node:assert/strict'

const memory = new Map()
globalThis.localStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, String(value)),
}

const { flushQueuedResponses, pendingCount, queueResponse } = await import('./offlineQueue.js')

test('keeps an offline response until a send succeeds', async () => {
  queueResponse({ checkpoint_id: 'checkpoint-1', transcript: 'A spoken explanation', language: 'en-IN', input_method: 'speech' })
  const failed = await flushQueuedResponses(async () => { throw new Error('offline') })
  assert.equal(failed.remaining, 1)
  const sent = []
  const completed = await flushQueuedResponses(async (item) => sent.push(item))
  assert.equal(completed.synced, 1)
  assert.equal(sent[0].transcript, 'A spoken explanation')
  assert.equal(pendingCount(), 0)
})
