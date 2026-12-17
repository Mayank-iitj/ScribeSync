import type { ExamRule, MatchAssignment, Profile, ReportBlock, ScribeRequest } from '../types/domain'
import { buildBackupChainAssignments } from '../lib/backupChain'
import { matchVolunteers } from '../lib/matching'

export interface AppState {
  profiles: Profile[]
  examRules: ExamRule[]
  requests: ScribeRequest[]
  assignments: MatchAssignment[]
  reports: ReportBlock[]
}

export function createDemoSeedState(): AppState {
  const profiles: Profile[] = [
    {
      id: 'demo-stu-1',
      authSub: 'demo-sub-stu-1',
      role: 'student',
      displayName: 'Ananya Sharma (Demo Student)',
      city: 'Pune',
      area: 'Kothrud',
      contactChannel: 'ananya.demo@example.org',
      subjects: ['Physics', 'Mathematics'],
      languages: ['English', 'Hindi'],
      availability: [],
      is18Plus: true,
      consentAt: '2027-01-01T09:00:00.000Z',
      verifiedAt: '2027-01-01T09:00:00.000Z',
      reliabilityScore: 100,
      isBlocked: false,
    },
    {
      id: 'demo-stu-2',
      authSub: 'demo-sub-stu-2',
      role: 'student',
      displayName: 'Rohan Verma (Other Student)',
      city: 'Pune',
      area: 'Baner',
      contactChannel: 'rohan.private@example.org',
      subjects: ['History'],
      languages: ['Hindi'],
      availability: [],
      is18Plus: true,
      consentAt: '2027-01-01T09:00:00.000Z',
      verifiedAt: '2027-01-01T09:00:00.000Z',
      reliabilityScore: 100,
      isBlocked: false,
    },
    {
      id: 'demo-vol-1',
      authSub: 'demo-sub-vol-1',
      role: 'volunteer',
      displayName: 'Aarav Kulkarni (Primary)',
      city: 'Pune',
      area: 'Kothrud',
      contactChannel: '+91-90000-11111 (Demo)',
      educationLevel: 'undergraduate',
      subjects: ['Physics', 'Mathematics'],
      languages: ['English', 'Hindi'],
      availability: [
        { date: '2027-01-14', window: 'morning' },
        { date: '2027-01-16', window: 'full_day' },
      ],
      is18Plus: true,
      consentAt: '2027-01-01T09:00:00.000Z',
      verifiedAt: '2027-01-02T10:00:00.000Z',
      reliabilityScore: 98,
      isBlocked: false,
    },
    {
      id: 'demo-vol-2',
      authSub: 'demo-sub-vol-2',
      role: 'volunteer',
      displayName: 'Meera Joshi (Standby 1)',
      city: 'Pune',
      area: 'Kothrud',
      contactChannel: '+91-90000-22222 (Demo)',
      educationLevel: 'undergraduate',
      subjects: ['Physics', 'Chemistry'],
      languages: ['English', 'Hindi'],
      availability: [
        { date: '2027-01-14', window: 'morning' },
        { date: '2027-01-16', window: 'full_day' },
      ],
      is18Plus: true,
      consentAt: '2027-01-01T09:00:00.000Z',
      verifiedAt: '2027-01-02T10:00:00.000Z',
      reliabilityScore: 92,
      isBlocked: false,
    },
    {
      id: 'demo-vol-3',
      authSub: 'demo-sub-vol-3',
      role: 'volunteer',
      displayName: 'Kabir Nair (Standby 2)',
      city: 'Pune',
      area: 'Baner',
      contactChannel: '+91-90000-33333 (Demo)',
      educationLevel: 'graduate',
      subjects: ['English', 'Mathematics'],
      languages: ['English', 'Hindi'],
      availability: [
        { date: '2027-01-14', window: 'morning' },
        { date: '2027-01-16', window: 'full_day' },
      ],
      is18Plus: true,
      consentAt: '2027-01-01T09:00:00.000Z',
      verifiedAt: '2027-01-02T10:00:00.000Z',
      reliabilityScore: 89,
      isBlocked: false,
    },
    {
      id: 'demo-vol-pending',
      authSub: 'demo-sub-vol-pending',
      role: 'volunteer',
      displayName: 'Priya Deshmukh (Pending Verification)',
      city: 'Pune',
      area: 'Shivajinagar',
      contactChannel: '+91-90000-44444 (Demo)',
      educationLevel: 'undergraduate',
      subjects: ['Biology', 'English'],
      languages: ['English', 'Hindi'],
      availability: [{ date: '2027-01-14', window: 'morning' }],
      is18Plus: true,
      consentAt: '2027-01-03T09:00:00.000Z',
      verifiedAt: null,
      reliabilityScore: 100,
      isBlocked: false,
    },
    {
      id: 'demo-coord-1',
      authSub: 'demo-sub-coord-1',
      role: 'coordinator',
      displayName: 'Dr. Kavita Rao (Disability Cell Coordinator)',
      city: 'Pune',
      area: 'Shivajinagar',
      contactChannel: 'coord.demo@example.org',
      subjects: [],
      languages: ['English', 'Hindi'],
      availability: [],
      is18Plus: true,
      consentAt: '2027-01-01T09:00:00.000Z',
      verifiedAt: '2027-01-01T09:00:00.000Z',
      reliabilityScore: 100,
      isBlocked: false,
    },
  ]

  const examRules: ExamRule[] = [
    {
      id: 'rule-cbse',
      examBody: 'CBSE',
      ruleSummary:
        'Scribe must be one step below candidate level or as approved by the exam centre. Please confirm exact rules with your institution.',
      maxScribeEducation: 'any',
      sameSubjectAllowed: true,
      sourceUrl: 'https://www.cbse.gov.in/',
      updatedAt: '2027-01-01T00:00:00.000Z',
    },
    {
      id: 'rule-upsc',
      examBody: 'UPSC / Government',
      ruleSummary:
        'Refer to current DEPwD / UPSC scribe guidelines for qualification limits and own-scribe declarations. Always confirm with your exam body.',
      maxScribeEducation: 'graduate',
      sameSubjectAllowed: true,
      sourceUrl: 'https://disabilityaffairs.gov.in/',
      updatedAt: '2027-01-01T00:00:00.000Z',
    },
    {
      id: 'rule-uni',
      examBody: 'University / College',
      ruleSummary:
        'Some universities require a scribe from a different subject stream. Check your disability cell circular before the exam.',
      maxScribeEducation: 'undergraduate',
      sameSubjectAllowed: false,
      sourceUrl: 'https://www.ugc.gov.in/',
      updatedAt: '2027-01-01T00:00:00.000Z',
    },
  ]

  const req1: ScribeRequest = {
    id: 'demo-req-1',
    studentId: 'demo-stu-1',
    examBody: 'CBSE',
    examName: 'Physics Paper I',
    examDate: '2027-01-14',
    startTime: '10:00',
    durationMins: 180,
    venue: 'Fergusson College Exam Hall B',
    city: 'Pune',
    area: 'Kothrud',
    subject: 'Physics',
    language: 'English',
    notes: 'Clear reading of circuit diagrams requested.',
    institutionConfirmed: true,
    status: 'matched',
    confirmationDeadline: '2027-01-13T10:00:00.000Z',
    matchedAt: '2027-01-05T10:25:00.000Z',
    createdAt: '2027-01-05T10:00:00.000Z',
  }

  const req2AtRisk: ScribeRequest = {
    id: 'demo-req-2',
    studentId: 'demo-stu-2',
    examBody: 'University / College',
    examName: 'Modern Indian History',
    examDate: '2027-01-18',
    startTime: '14:00',
    durationMins: 180,
    venue: 'SPPU Main Building, Hall 2',
    city: 'Pune',
    area: 'Baner',
    subject: 'History',
    language: 'Hindi',
    notes: 'Hindi dictation at steady pace.',
    institutionConfirmed: true,
    status: 'at_risk',
    confirmationDeadline: '2027-01-17T14:00:00.000Z',
    matchedAt: null,
    createdAt: '2027-01-06T09:00:00.000Z',
  }

  const candidates = matchVolunteers(req1, profiles, examRules[0])
  const req1Assignments = buildBackupChainAssignments(
    req1.id,
    candidates,
    '2027-01-05T10:05:00.000Z'
  ).map((a) =>
    a.slotRole === 'primary'
      ? { ...a, status: 'accepted' as const, respondedAt: '2027-01-05T10:25:00.000Z' }
      : a
  )

  return {
    profiles,
    examRules,
    requests: [req1, req2AtRisk],
    assignments: req1Assignments,
    reports: [],
  }
}
