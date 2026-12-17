# ScribeSync

![ScribeSync cover — exam-day support, in sync](public/scribesync-cover.svg)

**Accessible Exam Scribe Matching & BackupChain** — Built for the **AWS "Amplify Your Ideas" Hackathon** (`#social-good`).

## Problem
Students with visual impairments or print disabilities often rely on volunteer scribes for high-stakes exams. When a scribe cancels at the last minute, students risk missing their exam. Finding a verified, eligible volunteer quickly—and having a reliable backup—should not depend on frantic last-minute phone calls.

## Core Features
- **Role-Based Profiles (18+)**: Student, Volunteer, and Coordinator (college disability cell / NGO) with explicit privacy consent and zero disability certificate uploads.
- **Accessible Request Form (WCAG 2.2 AA)**: Keyboard-first with English (`en-IN`) and Hindi (`hi-IN`) Web Speech API voice input and pre-submit read-back confirmation.
- **Explainable Matching Engine**: Filters by verification, 18+, city, language, availability, and editable per-exam-body eligibility rules (`exam_rules` with official source links), then ranks by subject fit, distance band, and reliability—showing **why** each volunteer matched.
- **BackupChain**: Every request holds 1 primary and 2 standby volunteers. Cancellations or missed deadlines atomically promote `standby_1` then `standby_2`. Simultaneous acceptance is prevented via atomic database/state locking.
- **Coordinator Dashboard**: Verify volunteers, monitor at-risk/unfilled requests, manually assign volunteers, update exam rules, and review safety reports.
- **Exam-Day Card & Live Impact**: Downloadable exam-day checklist card and real-time impact metrics.
- **Try the Demo**: Isolated synthetic data with Student, Volunteer, and Coordinator views, reset button, and **Simulate Cancellation** button.

## Architecture
```mermaid
flowchart LR
  User["Student / Volunteer / Coordinator (WCAG 2.2 AA React + Vite)"] --> Auth["Amplify Gen 3 Auth"]
  User --> DataAPI["Amplify Gen 3 Data API (/rest)"]
  DataAPI --> RLS["Postgres Row-Level Security (select auth.uid())"]
  RLS --> Tables["profiles | exam_rules | scribe_requests | match_assignments | reports_blocks"]
  DataAPI --> RPC["accept_assignment() Atomic Lock"]
```

## Setup & Local Development
Prerequisites: Node.js 22.12+, npm 10+, AWS CLI v2 (`aws amplifygen3`), and AWS credentials (`aws login`).

```bash
npm install
npm test
npm run build
```

To initialize & deploy with **AWS Amplify Gen 3**:
```bash
aws amplifygen3 create --name scribesync
aws amplifygen3 deploy
```

## Live Preview
- **Preview URL (AWS Amplify Gen 3, `ap-southeast-2`)**: https://preview-rzrc--scribesync.amplify.app

## Tests
- `npm test` runs **21 tests across 7 files**:
  - Academic email validation (`src/lib/__tests__/academicEmail.test.ts`)
  - Matching rules (`src/lib/__tests__/matching.test.ts`)
  - BackupChain & simultaneous acceptance (`src/lib/__tests__/backupChain.test.ts`)
  - Cross-user RLS data isolation (`src/lib/__tests__/rlsFilter.test.ts`)
  - Amplify Gen 3 Data API & RPC adapter (`src/lib/__tests__/amplifySync.test.ts`)
  - Full E2E user flows (`src/__tests__/App.e2e.test.tsx`)
  - Automated WCAG 2.2 AA `axe-core` audit across all 7 views (`src/__tests__/accessibility.test.tsx` — 0 violations)

## Running Costs
Designed to run within the **AWS Amplify Gen 3 Basic (Free) tier** (static Vite hosting + Amplify Gen 3 Auth & managed Postgres within free-tier limits). No paid AWS services are added.

## License
MIT License — see [LICENSE](LICENSE).
