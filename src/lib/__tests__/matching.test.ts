import { describe, expect, it } from 'vitest'
import { matchVolunteers } from '../matching'
import type { ExamRule, Profile, ScribeRequest } from '../../types/domain'

const baseRequest: ScribeRequest = {
  id: 'req-1',
  studentId: 'stu-1',
  examBody: 'CBSE',
  examName: 'Class 12 Physics',
  examDate: '2027-01-10',
  startTime: '10:00',
  durationMins: 180,
  venue: 'Kendriya Vidyalaya, Sector 4',
  city: 'Pune',
  area: 'Kothrud',
  subject: 'Physics',
  language: 'English',
  notes: 'Need clear diagram description',
  institutionConfirmed: true,
  status: 'open',
  confirmationDeadline: '2027-01-09T10:00:00.000Z',
  matchedAt: null,
  createdAt: '2027-01-05T10:00:00.000Z',
}

function makeVolunteer(overrides: Partial<Profile> = {}): Profile {
  return {
    id: 'vol-1',
    authSub: 'sub-vol-1',
    role: 'volunteer',
    displayName: 'Aarav',
    city: 'Pune',
    area: 'Kothrud',
    educationLevel: 'undergraduate',
    subjects: ['Physics', 'Mathematics'],
    languages: ['English', 'Hindi'],
    availability: [{ date: '2027-01-10', window: 'morning' }],
    is18Plus: true,
    consentAt: '2027-01-01T00:00:00.000Z',
    verifiedAt: '2027-01-02T00:00:00.000Z',
    reliabilityScore: 95,
    isBlocked: false,
    ...overrides,
  }
}

describe('matchVolunteers', () => {
  it('filters out unverified, blocked, wrong city, wrong language, or unavailable volunteers', () => {
    const volunteers: Profile[] = [
      makeVolunteer({ id: 'vol-valid' }),
      makeVolunteer({ id: 'vol-unverified', verifiedAt: null }),
      makeVolunteer({ id: 'vol-blocked', isBlocked: true }),
      makeVolunteer({ id: 'vol-city', city: 'Mumbai' }),
      makeVolunteer({ id: 'vol-lang', languages: ['Marathi'] }),
      makeVolunteer({
        id: 'vol-time',
        availability: [{ date: '2027-01-10', window: 'afternoon' }],
      }),
    ]

    const results = matchVolunteers(baseRequest, volunteers)
    expect(results).toHaveLength(1)
    expect(results[0].volunteer.id).toBe('vol-valid')
    expect(results[0].reasons).toContain('Subject fit: Physics')
    expect(results[0].reasons).toContain('Nearby area (Kothrud)')
  })

  it('ranks by subject fit, distance band, and reliability with explainable reasons', () => {
    const vBest = makeVolunteer({
      id: 'vol-best',
      area: 'Kothrud',
      subjects: ['Physics'],
      reliabilityScore: 98,
    })
    const vCityOnly = makeVolunteer({
      id: 'vol-city-only',
      area: 'Baner',
      subjects: ['Physics'],
      reliabilityScore: 98,
    })
    const vNoSubject = makeVolunteer({
      id: 'vol-no-subj',
      area: 'Kothrud',
      subjects: ['History'],
      reliabilityScore: 90,
    })

    const results = matchVolunteers(baseRequest, [vNoSubject, vCityOnly, vBest])
    expect(results.map((r) => r.volunteer.id)).toEqual([
      'vol-best',
      'vol-city-only',
      'vol-no-subj',
    ])
  })

  it('enforces editable exam_rules (e.g. sameSubjectAllowed=false and maxScribeEducation)', () => {
    const strictRule: ExamRule = {
      id: 'rule-strict',
      examBody: 'State Board',
      ruleSummary: 'Scribe must be at most undergraduate and not from the same subject.',
      maxScribeEducation: 'undergraduate',
      sameSubjectAllowed: false,
      sourceUrl: 'https://example.edu/rules',
      updatedAt: '2027-01-01T00:00:00.000Z',
    }

    const vSameSubj = makeVolunteer({ id: 'vol-same-subj', subjects: ['Physics'] })
    const vOverqualified = makeVolunteer({
      id: 'vol-pg',
      educationLevel: 'postgraduate',
      subjects: ['History'],
    })
    const vEligible = makeVolunteer({
      id: 'vol-eligible',
      educationLevel: 'undergraduate',
      subjects: ['History'],
    })

    const results = matchVolunteers(baseRequest, [vSameSubj, vOverqualified, vEligible], strictRule)
    expect(results).toHaveLength(1)
    expect(results[0].volunteer.id).toBe('vol-eligible')
    expect(results[0].reasons).toContain('Eligible non-Physics scribe per State Board rule')
  })
})
