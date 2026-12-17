# AWS Agent Toolkit & `aws-amplify` Skill Proof Log

This file logs each use of the `aws-amplify` skill and `aws amplifygen3` CLI during the build of **ScribeSync** for the AWS "Amplify Your Ideas" hackathon.

## Setup Proof
- **AWS CLI v2 installed**: `aws-cli/2.44.2 Python/3.14.10 Windows/11 exe/AMD64`
- **Skill installation command**: `aws agent-toolkit add-skill --skill-name aws-amplify`
- **Output**: `Installed aws-amplify (v3) to Universal (Codex, Devin, Gemini CLI, OpenCode, Windsurf) -> C:\Users\MS\.agents\skills`

## Usage Log
| Timestamp (UTC) | Phase | Action / Skill Section Used | Outcome |
|---|---|---|---|
| 2026-12-17T13:06Z | Phase 0 | Installed `aws-amplify` (v3) via `aws agent-toolkit add-skill --skill-name aws-amplify` | Installed to `~/.agents/skills/aws-amplify` |
| 2026-12-17T13:07Z | Phase 1 | Read `SKILL.md`, `references/getting-started.md`, `references/backend-available.md`, `references/backend-auth-grants-rls.md`, `references/backend-sdk-client.md` | Confirmed Gen 3 (`amplify.jsonc`, `aws amplifygen3`), `(select auth.uid())` RLS pattern, explicit `GRANT`s, and that cron/scheduled jobs are not built into Amplify Gen 3 backend (page-load sweep required) |
| 2026-12-17T13:08Z | Phase 1 | Authored `migrations/0001_initial_schema.sql` using Gen 3 `public` schema, `GRANT`s, `(select auth.uid())` RLS policies, and atomic `accept_assignment` RPC | Ready for `local run` / `deploy` once AWS credentials (`aws login`) are configured |
| 2026-12-17T13:12Z | Phase 2 | Read `references/backend-page-with-login.md` and wired `@aws-amplifygen3/backend-client-js`, `amplify.jsonc`, and `vite.config.ts` `define` env injection | Ready for Amplify Gen 3 local & cloud deployment |
| 2026-12-17T14:59Z | Phase 3-6 | Deployed `preview` via `aws amplifygen3 deploy --region ap-southeast-2` (Deployment ID `ul97r6n3cs`) with `20261217145700_initial_schema.sql` | Backend READY, migration applied, `https://preview-rzrc--scribesync.amplify.app` returned HTTP 200 |
