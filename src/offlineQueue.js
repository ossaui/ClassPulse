const KEY = 'classpulse-pending-responses-v1'
function read() { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
function write(items) { localStorage.setItem(KEY, JSON.stringify(items.slice(-20))) }
export function queueResponse(item) { write([...read(), { ...item, queuedAt: Date.now() }]) }
export async function flushQueuedResponses(send) {
  const pending = read(); const unsent = []
  for (const item of pending) { try { await send(item) } catch { unsent.push(item) } }
  write(unsent); return { synced: pending.length - unsent.length, remaining: unsent.length }
}
export function pendingCount() { return read().length }
