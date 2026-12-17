/** Small atomic write helper: temp file + fsync + rename. */
import {
  closeSync,
  fsyncSync,
  mkdirSync,
  openSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import path from 'node:path'

export function writeFileAtomicSync(filePath, data, options = {}) {
  const dir = path.dirname(filePath)
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const temp = path.join(dir, `.${path.basename(filePath)}.${process.pid}.${Date.now()}.tmp`)
  let fd
  try {
    fd = openSync(temp, 'wx', options.mode ?? 0o600)
    writeFileSync(fd, data)
    fsyncSync(fd)
    closeSync(fd)
    fd = undefined
    renameSync(temp, filePath)
  } finally {
    if (fd !== undefined) {
      try { closeSync(fd) } catch {}
    }
    try { rmSync(temp, { force: true }) } catch {}
  }
}

export function writeJsonAtomicSync(filePath, value) {
  writeFileAtomicSync(filePath, `${JSON.stringify(value, null, 2)}\n`)
}