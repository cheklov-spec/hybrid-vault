import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough, Writable } from 'node:stream'
import { keychain } from '../lib/keychain.js'
import { adapter } from '../lib/native/transport.js'

const id = 'a'.repeat(64)
const sample = Buffer.alloc(32, 0xab)

// In-process stub only. Never invoke the system helper, even on a signed Mac.
function stub(serve, verify = () => true) {
  return adapter('/mock', verify, (file, args, opts) => {
    assert.equal(file, '/mock')
    assert.deepEqual(args, [])
    assert.deepEqual(opts.env, {})
    assert.equal(opts.shell, false)
    assert.deepEqual(opts.stdio, ['pipe', 'pipe', 'ignore'])
    const child = new EventEmitter()
    child.kill = () => true
    child.stdout = new PassThrough()
    child.stdin = new Writable({ write(frame, encoding, cb) {
      const { code = 0, bytes = Buffer.alloc(0) } = serve(frame)
      cb()
      queueMicrotask(() => {
        child.stdout.write(bytes.subarray(0, 3))
        child.stdout.end(bytes.subarray(3))
        child.emit('close', code, null)
      })
    } })
    return child
  })
}

test('keychain contract and fail-closed checks', async () => {
  assert.equal(typeof keychain.available, 'boolean')
  for (const method of ['put', 'get', 'remove']) assert.equal(typeof keychain[method], 'function')
  const unavailable = stub(assert.fail, () => false)
  await assert.rejects(unavailable.put(id, sample), {code: 'KEYCHAIN_UNAVAILABLE'})
  let trusted = true
  const testAdapter = stub(assert.fail, () => trusted)
  trusted = false
  await assert.rejects(testAdapter.get(id), {code: 'KEYCHAIN_UNAVAILABLE'})
  for (const bad of [null, 'A', id + '\n', 'x'.repeat(64)]) {
    await assert.rejects(testAdapter.remove(bad), {code: 'KEYCHAIN_INVALID_INPUT'})
  }
  for (const bad of [null, 'x'.repeat(32), Buffer.alloc(31), Buffer.alloc(33)]) {
    await assert.rejects(testAdapter.put(id, bad), {code: 'KEYCHAIN_INVALID_INPUT'})
  }
})

test('keychain transport uses binary pipes and returns exactly one complete key', async () => {
  const operations = []
  const api = stub(frame => {
    operations.push(frame[0])
    assert.equal(frame.toString('ascii', 1, 65), id)
    assert.equal(frame.length, frame[0] === 1 ? 97 : 65)
    if (frame[0] === 1) assert.deepEqual(frame.subarray(65), sample)
    return frame[0] === 2 ? {bytes: Buffer.from(sample)} : {}
  })
  assert.equal(await api.put(id, sample), undefined)
  assert.deepEqual(await api.get(id), sample)
  assert.equal(await api.remove(id), undefined)
  assert.deepEqual(operations, [1, 2, 3])
  assert.deepEqual(sample, Buffer.alloc(32, 0xab))
})

test('keychain protocol rejects malformed output, cancellation and authorization errors', async () => {
  for (const n of [0, 31, 33]) await assert.rejects(stub(() => ({bytes: Buffer.alloc(n)})).get(id))
  for (const [code, name] of [[3,'NOT_FOUND'],[4,'DUPLICATE'],[5,'CANCELLED'],[6,'AUTH_FAILED'],[7,'UNAVAILABLE'],[9,'FAILED']]) {
    await assert.rejects(stub(() => ({code, bytes: Buffer.from(sample)})).get(id), {
      code: `KEYCHAIN_${name}`, message: `KEYCHAIN_${name}`,
    })
  }
})
