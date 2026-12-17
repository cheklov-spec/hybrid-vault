import { spawn } from 'node:child_process'

const failures = new Map([
  [2, 'KEYCHAIN_INVALID_INPUT'], [3, 'KEYCHAIN_NOT_FOUND'],
  [4, 'KEYCHAIN_DUPLICATE'], [5, 'KEYCHAIN_CANCELLED'],
  [6, 'KEYCHAIN_AUTH_FAILED'], [7, 'KEYCHAIN_UNAVAILABLE'],
])
function fail(code = 'KEYCHAIN_FAILED') {
  return Object.assign(new Error(code), { code })
}

// Fixed binary frame: command byte, 64-byte hex identifier, optional 32-byte key.
// No shell, inherited environment, diagnostic output or temporary files.
export function adapter(executable, verified, launch = spawn) {
  const available = verified()
  async function run(op, id, key) {
    if (typeof id !== 'string' || !/^[a-fA-F0-9]{64}$/.test(id) ||
      (op === 1 && (!Buffer.isBuffer(key) || key.length !== 32))) {
      throw fail('KEYCHAIN_INVALID_INPUT')
    }
    if (!available || !verified()) throw fail('KEYCHAIN_UNAVAILABLE')
    const request = Buffer.alloc(op === 1 ? 97 : 65)
    request[0] = op
    request.write(id.toLowerCase(), 1, 64, 'ascii')
    if (op === 1) key.copy(request, 65)
    const reply = Buffer.alloc(op === 2 ? 32 : 0)
    let length = 0
    try {
      await new Promise((resolve, reject) => {
        const child = launch(executable, [], {
          shell: false, env: {}, cwd: '/', stdio: ['pipe', 'pipe', 'ignore'],
          timeout: 90000, killSignal: 'SIGKILL',
        })
        function abort() {
          child.kill('SIGKILL')
          reject(fail())
        }
        child.once('error', () => reject(fail()))
        child.stdin.once('error', abort)
        child.stdout.once('error', abort)
        child.stdout.on('data', chunk => {
          try {
            if (length + chunk.length > reply.length) return abort()
            length += chunk.copy(reply, length)
          } finally { chunk.fill(0) }
        })
        child.once('close', (code, signal) => {
          if (signal || code !== 0) reject(fail(failures.get(code)))
          else if (length !== reply.length) reject(fail('KEYCHAIN_BAD_RESPONSE'))
          else resolve()
        })
        child.stdin.end(request, () => request.fill(0))
      })
      if (op === 2) return reply
    } catch (error) {
      reply.fill(0)
      throw fail(/^KEYCHAIN_[A-Z_]+$/.test(error?.code) ? error.code : undefined)
    } finally { request.fill(0) }
  }
  return Object.freeze({ available,
    async put(vaultId, rawKey) { await run(1, vaultId, rawKey) },
    async get(vaultId) { return run(2, vaultId) },
    async remove(vaultId) { await run(3, vaultId) },
  })
}
