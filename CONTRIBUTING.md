# Contributing to Hybrid Vault for DeepSeek Harness

Use disposable credentials and a separate test environment. Read [SECURITY.md](SECURITY.md) before sharing diagnostics. Do not submit a real vault, backup, password, token, personal path or session history. Discuss potential vulnerabilities privately.

## Local development

Use Node.js 24 and a compatible DeepSeek Harness version (see `engines.dsh` in the package manifest). From the package root:

```sh
npm install --ignore-scripts
node --check client.js
npm test
```

The ordinary suite uses temporary data and simulated service responses. Do not enable hardware tests in unattended CI. To try the UI, use **Plugins → Add plugin** and supply the absolute path to the checkout. This links the directory. Use a disposable OS account or configure a separate `storeDir` through supported DSH configuration before any manual tests. A different chat alone does not isolate the default vault directory.

## Optional native build

Git sources include Swift code and build scripts, not native binaries. For **native arm64 DSH Desktop on Apple Silicon, macOS 13+**, review the scripts and Swift sources first. With Swift and the macOS SDK available, run the following manually from the package root:

```sh
sh lib/native/build-touch.sh
sh lib/native/build-watch.sh
```

These commands build local helpers and matching hash pins. Do not commit generated artifacts. No install lifecycle script should compile or launch them. The npm beta includes ad-hoc-signed helpers, not Developer ID releases. Do not weaken OS protections to make them run. A missing helper must not prevent use of the master password.

Only in a compatible DSH Desktop session, from the project directory, an explicit hardware test can be run with `HV_TEST_LOCAL_SENSOR=1 ELECTRON_RUN_AS_NODE=1 "$DSH_NODE_EXECUTABLE" --test test/touch.test.mjs`. Expect enrollment and unlock prompts for a disposable vault. Decline unexpected prompts. Plain Node does not enable the Desktop-only feature. Helper startup alone does not establish that actual sleep, screen-lock or user-switch events are delivered.

## Before proposing a change

1. Describe the affected user flow, failure case and expected behavior. Keep unrelated refactors separate. Update English and Russian UI copy and documentation together.
2. Add a regression test with synthetic data. Cover rejection paths, cancellation, stale state, retries and a locked vault where relevant. Never make live network calls in default tests.
3. Preserve owner-only controls for setup, unlock and approval. Do not send field values through chat, logs, command arguments or error messages. New network operations need an explicit destination policy and fresh consent.
4. Check first launch, password fallback, card continuation and backup import in an isolated profile. State which OS, architecture and DSH build were tested, and what remains unverified.
5. For packaging changes, inspect `npm pack --dry-run --ignore-scripts` and test a real tarball in a clean environment. Check expected files, translations, native permissions and hash pins. A source-only dry run is not proof that the release includes the correct helpers.

Run `node scripts/build-shield.mjs` after editing the Shield, access or connection UI fragments. The proposed npm release is `hybrid-vault@0.9.0-beta.1` under `beta`, not `latest`. Publishing is a separate maintainer action. Do not publish from a contribution checkout.
