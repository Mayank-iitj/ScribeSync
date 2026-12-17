export type UserRole = 'student' | 'volunteer' | 'coordinator'

export type EducationLevel =
  | 'high_school'
  | 'undergraduate'
  | 'graduate'
  | 'postgraduate'
  | 'other'

export type RequestStatus = 'open' | 'matched' | 'at_risk' | 'completed' | 'cancelled'

export type SlotRole = 'primary' | 'standby_1' | 'standby_2'

export type AssignmentStatus =
  | 'queued'
  | 'offered'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'expired'

export interface AvailabilitySlot {
  date: string // YYYY-MM-DD
  window: 'morning' | 'afternoon' | 'full_day'
}

export interface Profile {
  id: string
  authSub: string
  role: UserRole
  displayName: string
  city: string
  area?: string
  contactChannel?: string
  educationLevel?: EducationLevel
  subjects: string[]
  languages: string[]
  availability: AvailabilitySlot[]
  is18Plus: boolean
  consentAt: string
  verifiedAt: string | null
  reliabilityScore: number // 0 - 100
  isBlocked: boolean
}

export interface ExamRule {
  id: string
  examBody: string
  ruleSummary: string
  maxScribeEducation: EducationLevel | 'any'
  sameSubjectAllowed: boolean
  sourceUrl: string
  updatedAt: string
}

export interface ScribeRequest {
  id: string
  studentId: string
  examBody: string
  examName: string
  examDate: string // YYYY-MM-DD
  startTime: string // HH:MM
  durationMins: number
  venue: string
  city: string
  area?: string
  subject: string
  language: string
  notes: string
  institutionConfirmed: boolean
  status: RequestStatus
  confirmationDeadline: string // ISO timestamp
  matchedAt: string | null
  createdAt: string
}

export interface MatchAssignment {
  id: string
  requestId: string
  volunteerId: string
  slotRole: SlotRole
  status: AssignmentStatus
  matchReasons: string[]
  matchScore: number
  offeredAt: string | null
  respondedAt: string | null
}

export interface MatchCandidate {
  volunteer: Profile
  score: number
  reasons: string[]
  distanceBand: 'same_area' | 'same_city'
}

export interface ReportBlock {
  id: string
  reporterId: string
  targetUserId: string
  reason: string
  blockActive: boolean
  createdAt: string
}

export interface ImpactMetrics {
  totalRequests: number
  matchedRequests: number
  medianTimeToMatchMins: number | null
  backupsUsed: number
  activeVolunteers: number
}
