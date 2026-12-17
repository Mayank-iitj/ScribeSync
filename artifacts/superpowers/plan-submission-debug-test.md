# Brainstorm & Plan: Debug and Test ScribeSync for Submission

## 1. Brainstorm

### Goal
Ensure ScribeSync is bug-free, deployment-ready, and thoroughly tested across build, lint, unit/E2E/accessibility tests, and live UI preview before hackathon submission.

### Findings from Codebase Audit
1. **Amplify Gen 3 build failure (`amplify.jsonc`)**:
   - `deploy.install` is `"npm ci"`, which failed in deployment `dmmypge3sn` with `EUSAGE` when `package-lock.json` was missing in the build snapshot.
   - Missing `"spa_fallback": "/index.html"` for static SPA routing fallback.
2. **Runtime & Auth Resilience (`src/App.tsx`)**:
   - `JSON.parse(localStorage.getItem('scribesync_pending_profile'))` is called without `try/catch` in two places (mount session restore and `signin`), risking an uncaught `SyntaxError` crash.
   - `useEffect` async calls (`fetchPublicExamRules`, `client.auth.getSession()`, `fetchAppSnapshot`) lack `.catch()` handlers and cancellation guards on mount.
   - `handleSignUp` / `handleSendOtp` / `handleResendVerification` should ensure `setIsLoading(false)` in `try/finally` or `catch` so the UI never gets stuck in a loading state if a network call throws.
3. **Test & Documentation Hygiene**:
   - `src/__tests__/accessibility.test.tsx` passes all assertions, but emits React `act(...)` warnings.
   - `README.md` states `16 tests across 6 files` (stale; currently 20 tests across 7 files) and has a stray trailing `# ScribeSync` heading at line 59.
4. **Live UI & Regression Verification**:
   - Add regression tests for malformed `localStorage` pending profile JSON and auth error resilience.
   - Verify the production build (`npm run build` + `vite preview`) in a real browser for zero console errors and working Student / Volunteer / Coordinator / Demo / BackupChain flows.

### Constraints & Risks
- Do not deploy to `production` without explicit user approval.
- Preserve all existing privacy, RLS, and accessibility guarantees (zero `axe-core` violations).

### Acceptance Criteria
- `amplify.jsonc` safely handles both `package-lock.json` present and absent, plus `spa_fallback`.
- `src/App.tsx` safely parses `localStorage` and handles async auth/sync rejections without uncaught errors or stuck loading state.
- `npm run lint`, `npx tsc --noEmit`, `npm test`, and `npm run build` all pass cleanly.
- Live `vite preview` renders and passes interactive smoke checks with zero console/page errors.

## 2. Step-by-Step Plan

1. **Fix `amplify.jsonc`**:
   - Update `deploy.install` to `"if [ -f package-lock.json ]; then npm ci; else npm install; fi"`.
   - Add `"spa_fallback": "/index.html"`.
2. **Harden `src/App.tsx` auth & sync error handling**:
   - Extract a safe `readPendingProfile()` helper with `try/catch` around `JSON.parse`.
   - Add cancellation guards and `.catch()` handlers to mount/session `useEffect` calls.
   - Wrap remote auth calls in `try/catch/finally` so `isLoading` always resets and errors surface in `errorBanner`.
3. **Fix test warnings & add regression tests**:
   - Clean up `act(...)` warnings in `src/__tests__/accessibility.test.tsx` if caused by async state updates.
   - Add regression test(s) for malformed `scribesync_pending_profile` in `localStorage` and auth error handling.
4. **Update `README.md`**:
   - Update test count to match actual test suite and remove stray trailing `# ScribeSync`.
5. **Full Verification**:
   - Run `npm run lint`, `npx --no-install tsc --noEmit`, `npm test`, `npm run build`.
   - Run live `vite preview` smoke check in browser to verify zero console errors and core flows.
6. **Review Pass & Summary**:
   - Perform Blocker/Major/Minor/Nit review pass and present exact verification results and next steps (including asking before any production deploy).
