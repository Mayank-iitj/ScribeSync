# ScribeSync — Product Truth

## What ScribeSync Is
ScribeSync is an accessible, privacy-first exam scribe coordination platform built on AWS Amplify Gen 3. It matches adult students (18+) who need an exam scribe with verified community volunteers (18+) and college/NGO coordinators.

## Core Mechanism
- **Explainable Matching**: Deterministic, auditable rules filter by verification, 18+, city, language, availability, and editable per-exam-body rules (`exam_rules` with official source links), then rank by subject fit, distance band, and reliability score.
- **BackupChain**: Every request holds 1 primary and 2 standby volunteers (`primary`, `standby_1`, `standby_2`). If the primary cancels or misses the confirmation deadline, `standby_1` (then `standby_2`) is atomically promoted, while simultaneous acceptance is prevented by Postgres row locking (`accept_assignment`).
- **Accessibility & Privacy**: WCAG 2.2 AA compliance, English (`en-IN`) and Hindi (`hi-IN`) browser voice input with keyboard fallback and read-back confirmation, zero disability certificate uploads, and post-acceptance contact reveal enforced by Postgres Row-Level Security (RLS).
