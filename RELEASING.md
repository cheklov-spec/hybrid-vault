# Publishing the beta

Nothing here publishes automatically. Use an Apple Silicon Mac with Node 24, npm, Git, Swift and the macOS SDK. The Git repository holds source, not executable helpers. Distribution artifacts are built separately.

## Before making anything public

1. Confirm publishing rights and a security contact. Verify that LICENSE and the npm SPDX identifier match Apache-2.0. Check dependency licenses and native redistribution rights.
2. Verify that the npm account controls the intended name. Registry 404 does not reserve a name. If changing it, update both the manifest and the patch package name, the release check, documentation and tests. Do not impersonate an official DSH package.
3. Create an empty GitHub repository, preferably private for review. Set the real repository, homepage and issues URLs in the manifest, refresh the lockfile with `npm install --package-lock-only --ignore-scripts`, and enable private vulnerability reporting. Replace pre-publication wording in both READMEs when appropriate.
4. Review `git status --short`, `git diff --cached --stat` and `git diff --cached --check`. Never stage credentials, vault data, private files or user-specific paths. Commit and push only after review. Use a protected release branch and require passing CI.

## Build from the reviewed checkout

```sh
npm ci --ignore-scripts
sh lib/native/build-touch.sh
sh lib/native/build-watch.sh
npm test
npm audit --omit=dev
npm run check:release
npm pack --ignore-scripts
shasum -a 256 hybrid-vault-0.6.0-beta.1.tgz
```

Inspect the tarball, install it in an isolated test profile and test first use, password-only access, supported and unavailable sensors and backup recovery. Never disable Gatekeeper. If any inputs change, rebuild, retest and recompute the checksum. Archive the exact tested tarball for GitHub Releases. GitHub source ZIPs intentionally do not contain the executables.

## Explicit publication only

Sign in using npm's browser login and enable 2FA. Never place tokens in chat or source. Publish the exact tested tarball, not a modified working directory. Publishing a tarball bypasses the project's prepublishOnly check, so run all checks above first.

```sh
npm whoami --registry=https://registry.npmjs.org/
npm publish ./hybrid-vault-0.6.0-beta.1.tgz --access public --tag beta --dry-run
# Only after approval, remove --dry-run from the previous command.
```

After publishing, verify `npm view hybrid-vault@beta version dist.integrity`, compare integrity with the tested package and try **Plugins → Add plugin** on a clean profile. Tag the reviewed commit `v0.6.0-beta.1`. Attach the tested tarball and checksum to a GitHub pre-release. Never reuse a published version.
