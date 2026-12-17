# Brainstorm & Plan: Fix Failed Amplify Gen 3 Deployment `dmmypge3sn`

## 1. Brainstorm

### Goal
Fix the `BUILD_FAILED` error on AWS Amplify Gen 3 deployment `dmmypge3sn` (`scribesync`, `production`, `ap-southeast-2`) so `deploy.install` and `deploy.build` succeed and the app can be redeployed cleanly.

### Observed Evidence
- **Build log (`dmmypge3sn`)**:
  - `[auth]` configuration validated (`email=on`).
  - Build failed at `> npm ci` with `npm error code EUSAGE`:
    `The npm ci command can only install with an existing package-lock.json or npm-shrinkwrap.json with lockfileVersion >= 1.`
- **Local workspace (`c:\Users\MS\.gemini\antigravity\scratch\scribesync`)**:
  - `amplify.jsonc` sets `"deploy.install": "npm ci"`, `"deploy.build": "npm run build"`, `"deploy.output_directory": "dist"`.
  - `package-lock.json` exists (`lockfileVersion: 3`), is tracked in git (`5e03955`, matching `origin/main`), is not ignored by `.gitignore`, and there is no `.amplifyignore`.
  - `npm ci --dry-run` and `npm run build` (`tsc -b && vite build`) both pass locally.
  - `aws` CLI is not installed on Windows; WSL has `aws-cli/2.31.35` without the `amplifygen3` subcommand or configured credentials.

### Root Cause
`amplify.jsonc` specifies `"install": "npm ci"`, which strictly requires `package-lock.json` in the build container's working directory and aborts with `EUSAGE` when it is missing from the build snapshot (e.g., if the deployment built from a commit/upload without `package-lock.json` or before it was present in the build context).

### Constraints & Risks
- **Production safety**: Must not deploy to `production` without explicit user confirmation.
- **Uncommitted local changes**: The working tree currently has staged and unstaged edits (including `amplify.jsonc`, `migrations/`, and `src/`). Any `aws amplifygen3 deploy -e production` uploads the working tree on disk (minus `.gitignore` paths).
- **Acceptance Criteria**:
  1. `amplify.jsonc` `deploy.install` handles both presence and absence of `package-lock.json` without failing with `EUSAGE`.
  2. Local `npm run lint`, `npm test`, and `npm run build` pass.
  3. Production deploy command is ready for the user to run (or for us to run after approval once AWS CLI v2 with `amplifygen3` and credentials are available).

## 2. Step-by-Step Plan

1. **Update `amplify.jsonc`**:
   - Change `"install": "npm ci"` to `"install": "if [ -f package-lock.json ]; then npm ci; else npm install; fi"` (or `"npm install"`).
2. **Verify locally**:
   - Run `npm run lint`
   - Run `npm test`
   - Run `npm run build`
3. **Review & Confirm**:
   - Review the diff in `amplify.jsonc` and note uncommitted `migrations/` and `src/` changes that would ship in a CLI deploy.
   - Ask the user for confirmation before deploying to `production` (and note AWS CLI v2 + credentials requirement).
