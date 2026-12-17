# Review & Finish: ScribeSync Pre-Production & Submission Pass

## 1. Review Pass (By Severity)

### Blockers
- **Production deployment CLI & credentials missing locally**:
  - Windows has no `aws` binary on `PATH`.
  - WSL has `/usr/bin/aws` (`aws-cli/2.31.35`), which is older than the `amplifygen3` subcommand (`Found invalid choice 'amplifygen3'`) and has no AWS credentials (`Unable to locate credentials`).
  - Therefore, `aws amplifygen3 deploy -e production` cannot be executed from this environment until AWS CLI v2 (latest) is installed and authenticated.

### Majors
- **Live browser QA skipped**:
  - `npm run preview -- --port 4173 --strictPort` started cleanly, but the `browser` subagent could not connect to Chrome (`Could not find DevToolsActivePort`).
  - All 7 views and interactive flows are covered in jsdom by `App.e2e.test.tsx` and `accessibility.test.tsx`.

### Minors
- **Uncommitted working tree changes**:
  - Multiple pre-existing staged/unstaged changes exist in `migrations/` (including `migrations/20261217160000_fix_rls_recursion.sql`), `src/`, `README.md`, and `amplify.jsonc`. Commit and push to `main` (or verify `git status`) before running a production deploy so Git-based and CLI-based deploys match.

### Nits
- `README.md` still references the preview URL `https://preview-rzrc--scribesync.amplify.app` — update to the production URL once `deploy -e production` succeeds if desired for submission.

## 2. Changes Applied
- `amplify.jsonc`: Updated `deploy.install` to `"if [ -f package-lock.json ]; then npm ci; else npm install; fi"` and added `"spa_fallback": "/index.html"`.
- `src/App.tsx`: Added `readPendingProfile()` / `clearPendingProfile()` with `try/catch`, added cancellation guards and `.catch()` handlers to mount/session `useEffect` hooks, and wrapped remote auth calls in `try/catch/finally`.
- `src/__tests__/App.e2e.test.tsx`: Added regression test for malformed `scribesync_pending_profile` recovery and Email OTP flow.
- `src/__tests__/accessibility.test.tsx`: Wrapped navigation clicks in `act(...)` to eliminate React `act(...)` warnings.
- `README.md`: Updated test count to `21 tests across 7 files` and removed stray trailing `# ScribeSync`.

## 3. Verification Results (All Run After Final Edit)
- `npm run lint` (`oxlint`): **Passed** — 0 warnings, 0 errors (33 files).
- `npx --no-install tsc --noEmit`: **Passed** — 0 errors.
- `npm test` (`vitest run`): **Passed** — 7 test files, 21 tests passed, 0 `act(...)` warnings, 0 `axe-core` violations.
- `npm run build` (`tsc -b && vite build`): **Passed** — built `dist/` in 4.46s.
