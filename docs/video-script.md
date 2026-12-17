# ScribeSync — Hackathon Video Script (< 3 Minutes)

## Video Description (Copy-Paste)
```text
#AWSAmplifyCompetition
ScribeSync is an accessible exam scribe matching app with BackupChain, built for the AWS Amplify Your Ideas Hackathon (#social-good).
Live Demo: <ADD_PRODUCTION_URL>
GitHub (MIT): <ADD_GITHUB_REPO_URL>
```

---

## Script (~2 min 30 sec)

### [0:00 – 0:20] Hook & Live Demo First (within 20 seconds)
- **Visual:** Screen recording of ScribeSync live on screen, clicking **Try the demo**.
- **Narration:** "I built ScribeSync for the **AWS Amplify Your Ideas Competition**. For a student who needs an exam scribe, a last-minute cancellation can mean missing an entire exam. Here is ScribeSync running live: one click on **Try the demo** opens the Student, Volunteer, and Coordinator views."

### [0:20 – 0:55] Voice Request & Read-Back (WCAG 2.2 AA)
- **Visual:** Student view -> New Exam Scribe Request -> click **Voice** button (English or Hindi) -> click **Review & Read Back** -> show **Read Aloud** & editable exam rule link.
- **Narration:** "Accessibility comes first. Students can type with full keyboard navigation or dictate in English or Hindi using browser speech recognition. Before submitting, ScribeSync reads back the request and links to editable exam-body rules—without ever asking for disability certificate uploads."

### [0:55 – 1:35] Explainable Matching & BackupChain Cancellation
- **Visual:** Show the 3-slot BackupChain (`Primary`, `Standby 1`, `Standby 2`) and **Why matched** reasons -> click **Simulate Cancellation** -> show `Primary` cancelled and `Standby 1` automatically promoted to `Offered`.
- **Narration:** "Our rule-based matcher filters by eligibility, city, language, and availability, and shows *why* each volunteer matched. Every request holds one primary and two standby volunteers in **BackupChain**. Watch what happens when I click **Simulate Cancellation**: the primary is marked cancelled, and Standby 1 is atomically promoted—while Postgres row-level security ensures contact details stay hidden until acceptance."

### [1:35 – 2:05] Coordinator, Exam-Day Card & Impact
- **Visual:** Click **Download Exam-Day Card** -> switch to **Coordinator** view (verify volunteer, at-risk queue) -> switch to **Impact** tab.
- **Narration:** "Once matched, students can download an Exam-Day Card with venue-only meeting reminders. Coordinators can verify volunteers and step in on at-risk requests, and the Impact page tracks live matches and backups used."

### [2:05 – 2:30] Real User Result & Close
- **Visual:** Show `[PLACEHOLDER: Quote or result from your 3 students & 10 volunteers]`.
- **Narration:** "[Insert your real user feedback here.] ScribeSync runs on AWS Amplify Gen 3 within the free tier, open-sourced under MIT. Thank you for watching!"
