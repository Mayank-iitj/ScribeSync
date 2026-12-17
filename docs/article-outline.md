# ScribeSync — Hackathon Article Outline (500+ Words)

**Category:** `#social-good` | **Event:** AWS "Amplify Your Ideas" Hackathon

## 1. Overview (approx. 100 words)
ScribeSync is an accessible web application built with React, TypeScript, Vite, Tailwind CSS, and AWS Amplify Gen 3 that connects adult students (18+) who need an exam scribe with verified community volunteers (18+) and college/NGO coordinators. Unlike ad-hoc spreadsheets or messaging groups, ScribeSync pairs an explainable matching engine with **BackupChain**—an automatic three-deep volunteer queue (one primary and two standbys) that promotes a backup volunteer the moment a primary cancels or misses a confirmation deadline.

## 2. The Problem & Why It Matters (approx. 130 words)
Across India and globally, students with visual impairments, temporary injuries, or print disabilities depend on exam scribes to write timed assessments. Yet coordinating a scribe is fragile: rules vary across exam bodies (CBSE, UPSC, state universities), volunteers sometimes cancel hours before an exam, and students often have to share sensitive personal details in unmoderated group chats. A single last-minute cancellation can cost a student an entire academic year. ScribeSync solves this by enforcing minimum data collection (no disability certificate uploads), revealing contact details only after a volunteer accepts, advising venue-only meetings, and building redundancy into every match from day one.

## 3. My "Aha" Moment *(To be completed from real experience)*
> **[PLACEHOLDER — Write from your real experience]**
> Describe the exact moment during conversations with a disability cell, NSS unit, blind school, or during testing when the core design clicked (for example, watching how a student or coordinator reacted to BackupChain or voice read-back).

## 4. Community Tip / Resource (approx. 100 words)
If you are building accessibility-first apps with AWS Amplify Gen 3, two practices made the biggest difference for us:
1. **Treat accessibility as architecture, not polish**: Build keyboard navigation, `aria-live` status announcements, 44px touch targets, and non-colour status indicators into your base components (`StatusBadge`, `VoiceInputButton`) from the first commit, and test at 360px width and 200% zoom.
2. **Keep Postgres Row-Level Security explicit**: In Amplify Gen 3 migrations, always pair `GRANT` statements with `(select auth.uid())` RLS policies and test cross-user isolation early.

## 5. Lessons Learned & What I Would Change (approx. 110 words)
Reading the `aws-amplify` Gen 3 skill early prevented mixing Gen 2 (`ampx`) patterns with Gen 3 (`aws amplifygen3` + `migrations/`). One important platform limitation we discovered is that Amplify Gen 3's managed backend does not currently include built-in cron/scheduled jobs. To handle confirmation-deadline expirations without adding paid external services, we implemented an idempotent deadline sweep on page load. In a future iteration with a dedicated scheduler, I would move that sweep to a periodic worker that also sends SMS/email reminders before a deadline expires.

## 6. Real User Results *(To be completed from real feedback)*
> **[PLACEHOLDER — Write from your 3+ students & 10+ volunteers trial]**
> Summarize feedback from real students, volunteers, and disability-cell coordinators (with their permission).

## 7. Running Cost & Links (approx. 70 words)
- **Running Cost:** \$0/month on the AWS Amplify Gen 3 Basic (Free) tier for hosting, Auth, and managed Postgres within free-tier usage limits.
- **Category:** `#social-good`
- **Live App URL:** `<ADD_PRODUCTION_URL>`
- **GitHub Repository (MIT):** `<ADD_GITHUB_REPO_URL>`
