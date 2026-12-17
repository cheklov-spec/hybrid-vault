import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { adapter } from './native/transport.js'
import { teamId } from './native/trust.js'

const bundle = fileURLToPath(new URL('./native/HybridVaultKeychain.app', import.meta.url))
const executable = `${bundle}/Contents/MacOS/HybridVaultKeychain`
const bundleId = 'ai.hplatform.hybrid-vault.keychain'

// Package presence is not evidence that the embedded program can be trusted.
// Verify the sealed app, not just the executable. Never run a probe on import.
function verified() {
  if (process.platform !== 'darwin' || !/^[A-Z0-9]{10}$/.test(teamId)) return false
  const identifier = `${teamId}.${bundleId}`
  const requirement = [
    'anchor apple generic', `identifier "${bundleId}"`,
    'certificate 1[field.1.2.840.113635.100.6.2.6] exists',
    'certificate leaf[field.1.2.840.113635.100.6.1.13] exists',
    `certificate leaf[subject.OU] = "${teamId}"`,
    `entitlement["com.apple.application-identifier"] = "${identifier}"`,
    `entitlement["keychain-access-groups"] = "${identifier}"`,
    'notarized',
  ].join(' and ')
  const check = spawnSync('/usr/bin/codesign', [
    '--verify', '--strict', '--all-architectures', '-R', '=' + requirement, bundle,
  ], { stdio: 'ignore', timeout: 5000, env: {} })
  return !check.error && check.status === 0
}

export const keychain = adapter(executable, verified)
