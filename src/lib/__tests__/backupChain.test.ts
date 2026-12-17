import { describe, expect, it } from 'vitest'
import {
  acceptAssignmentAtomic,
  buildBackupChainAssignments,
  cancelAndPromoteBackup,
  sweepExpiredDeadlines,
} from '../backupChain'
import type { MatchCandidate, Profile, ScribeRequest } from '../../types/domain'

const req: ScribeRequest = {
  id: 'req-bc-1',
  studentId: 'stu-1',
  examBody: 'CBSE',
  examName: 'Mathematics',
  examDate: '2027-01-12',
  startTime: '09:30',
  durationMins: 180,
  venue: 'City High School',
  city: 'Pune',
  subject: 'Mathematics',
  language: 'English',
  notes: '',
  institutionConfirmed: true,
  status: 'open',
  confirmationDeadline: '2027-01-11T09:30:00.000Z',
  matchedAt: null,
  createdAt: '2027-01-05T09:30:00.000Z',
}

function candidate(id: string, score: number): MatchCandidate {
  const volunteer: Profile = {
    id,
    authSub: `sub-${id}`,
    role: 'volunteer',
    displayName: id,
    city: 'Pune',
    subjects: ['Mathematics'],
    languages: ['English'],
    availability: [{ date: '2027-01-12', window: 'morning' }],
    is18Plus: true,
    consentAt: '2027-01-01T00:00:00.000Z',
    verifiedAt: '2027-01-02T00:00:00.000Z',
    reliabilityScore: 95,
    isBlocked: false,
  }
  return { volunteer, score, reasons: ['Subject fit'], distanceBand: 'same_city' }
}

describe('BackupChain', () => {
  it('assigns primary (offered) and two standby volunteers (queued)', () => {
    const assignments = buildBackupChainAssignments(req.id, [
      candidate('v1', 95),
      candidate('v2', 88),
      candidate('v3', 80),
      candidate('v4', 70),
    ])

    expect(assignments).toHaveLength(3)
    expect(assignments[0]).toMatchObject({ volunteerId: 'v1', slotRole: 'primary', status: 'offered' })
    expect(assignments[1]).toMatchObject({ volunteerId: 'v2', slotRole: 'standby_1', status: 'queued' })
    expect(assignments[2]).toMatchObject({ volunteerId: 'v3', slotRole: 'standby_2', status: 'queued' })
  })

  it('prevents simultaneous acceptance by two volunteers', () => {
    const base = buildBackupChainAssignments(req.id, [candidate('v1', 95), candidate('v2', 88)])
    // Simulate a race where both v1 and v2 see offered assignments
    const bothOffered = base.map((a) => ({ ...a, status: 'offered' as const }))

    const first = acceptAssignmentAtomic(req, bothOffered, bothOffered[0].id, 'v1')
    expect(first.accepted).toBe(true)
    expect(first.request.status).toBe('matched')

    const second = acceptAssignmentAtomic(first.request, first.assignments, bothOffered[1].id, 'v2')
    expect(second.accepted).toBe(false)
    expect(second.message).toMatch(/already accepted/i)
  })

  it('promotes standby_1 then standby_2 on cancellation, and marks at_risk when exhausted', () => {
    const base = buildBackupChainAssignments(req.id, [
      candidate('v1', 95),
      candidate('v2', 88),
      candidate('v3', 80),
    ])

    // Primary cancels -> standby_1 offered
    const step1 = cancelAndPromoteBackup(req, base, base[0].id, 'cancelled')
    expect(step1.promotedAssignment?.volunteerId).toBe('v2')
    expect(step1.promotedAssignment?.slotRole).toBe('standby_1')
    expect(step1.request.status).toBe('open')

    // standby_1 cancels -> standby_2 offered
    const step2 = cancelAndPromoteBackup(step1.request, step1.assignments, base[1].id, 'cancelled')
    expect(step2.promotedAssignment?.volunteerId).toBe('v3')
    expect(step2.promotedAssignment?.slotRole).toBe('standby_2')

    // standby_2 cancels -> no backup left -> at_risk
    const step3 = cancelAndPromoteBackup(step2.request, step2.assignments, base[2].id, 'cancelled')
    expect(step3.promotedAssignment).toBeNull()
    expect(step3.request.status).toBe('at_risk')
  })

  it('sweeps expired deadlines and promotes standby_1', () => {
    const expiredReq: ScribeRequest = {
      ...req,
      confirmationDeadline: '2027-01-10T00:00:00.000Z',
    }
    const base = buildBackupChainAssignments(expiredReq.id, [
      candidate('v1', 95),
      candidate('v2', 88),
    ])

    const swept = sweepExpiredDeadlines([expiredReq], base, '2027-01-10T01:00:00.000Z')
    expect(swept.promotedCount).toBe(1)
    expect(swept.assignments.find((a) => a.volunteerId === 'v1')?.status).toBe('expired')
    expect(swept.assignments.find((a) => a.volunteerId === 'v2')?.status).toBe('offered')
  })
})
