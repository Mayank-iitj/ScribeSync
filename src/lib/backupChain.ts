import type { MatchAssignment, MatchCandidate, ScribeRequest, SlotRole } from '../types/domain'

const SLOT_ORDER: SlotRole[] = ['primary', 'standby_1', 'standby_2']

/**
 * Creates up to 3 BackupChain assignments (1 primary + 2 standby) from ranked candidates.
 * The primary slot is immediately 'offered'; standbys are 'queued'.
 */
export function buildBackupChainAssignments(
  requestId: string,
  candidates: MatchCandidate[],
  nowIso: string = new Date().toISOString(),
  idFactory: (slot: SlotRole) => string = (slot) => `${requestId}-${slot}`
): MatchAssignment[] {
  return candidates.slice(0, 3).map((candidate, index) => {
    const slotRole = SLOT_ORDER[index]
    return {
      id: idFactory(slotRole),
      requestId,
      volunteerId: candidate.volunteer.id,
      slotRole,
      status: slotRole === 'primary' ? 'offered' : 'queued',
      matchReasons: candidate.reasons,
      matchScore: candidate.score,
      offeredAt: slotRole === 'primary' ? nowIso : null,
      respondedAt: null,
    }
  })
}

export interface AcceptResult {
  accepted: boolean
  message: string
  assignments: MatchAssignment[]
  request: ScribeRequest
}

/**
 * Atomic in-memory/client-side guard mirroring the Postgres `accept_assignment` RPC.
 * Ensures two volunteers cannot accept the same request simultaneously.
 */
export function acceptAssignmentAtomic(
  request: ScribeRequest,
  assignments: MatchAssignment[],
  assignmentId: string,
  volunteerId: string,
  nowIso: string = new Date().toISOString()
): AcceptResult {
  const alreadyAccepted = assignments.some(
    (a) => a.requestId === request.id && a.status === 'accepted'
  )
  if (alreadyAccepted) {
    return {
      accepted: false,
      message: 'Slot already accepted by another volunteer',
      assignments,
      request,
    }
  }

  const target = assignments.find(
    (a) => a.id === assignmentId && a.requestId === request.id && a.volunteerId === volunteerId
  )
  if (!target) {
    return {
      accepted: false,
      message: 'Assignment not found for volunteer',
      assignments,
      request,
    }
  }

  if (target.status !== 'offered') {
    return {
      accepted: false,
      message: 'Assignment is no longer offered',
      assignments,
      request,
    }
  }

  const nextAssignments = assignments.map((a) =>
    a.id === assignmentId ? { ...a, status: 'accepted' as const, respondedAt: nowIso } : a
  )

  const nextRequest: ScribeRequest = {
    ...request,
    status: 'matched',
    matchedAt: request.matchedAt ?? nowIso,
  }

  return {
    accepted: true,
    message: 'Accepted',
    assignments: nextAssignments,
    request: nextRequest,
  }
}

export interface BackupPromotionResult {
  promotedAssignment: MatchAssignment | null
  assignments: MatchAssignment[]
  request: ScribeRequest
}

/**
 * Cancels or expires the current active assignment and promotes the next queued standby
 * (`standby_1` then `standby_2`). Marks request 'at_risk' if no standby remains.
 */
export function cancelAndPromoteBackup(
  request: ScribeRequest,
  assignments: MatchAssignment[],
  assignmentId: string,
  newStatus: 'cancelled' | 'declined' | 'expired' = 'cancelled',
  nowIso: string = new Date().toISOString(),
  deadlineHours: number = 4
): BackupPromotionResult {
  const updated = assignments.map((a) =>
    a.id === assignmentId && a.requestId === request.id
      ? { ...a, status: newStatus, respondedAt: nowIso }
      : a
  )

  const nextStandby = SLOT_ORDER.slice(1)
    .map((role) =>
      updated.find(
        (a) => a.requestId === request.id && a.slotRole === role && a.status === 'queued'
      )
    )
    .find((a): a is MatchAssignment => Boolean(a))

  if (!nextStandby) {
    return {
      promotedAssignment: null,
      assignments: updated,
      request: { ...request, status: 'at_risk' },
    }
  }

  const promotedAssignment: MatchAssignment = {
    ...nextStandby,
    status: 'offered',
    offeredAt: nowIso,
  }

  const nextAssignments = updated.map((a) =>
    a.id === promotedAssignment.id ? promotedAssignment : a
  )

  const nextDeadline = new Date(
    new Date(nowIso).getTime() + deadlineHours * 60 * 60 * 1000
  ).toISOString()

  return {
    promotedAssignment,
    assignments: nextAssignments,
    request: {
      ...request,
      status: 'open',
      confirmationDeadline: nextDeadline,
    },
  }
}

/**
 * Checks for any offered assignment whose request confirmationDeadline has passed,
 * and triggers BackupChain promotion. Used on page load when scheduled jobs are unavailable.
 */
export function sweepExpiredDeadlines(
  requests: ScribeRequest[],
  assignments: MatchAssignment[],
  nowIso: string = new Date().toISOString()
): { requests: ScribeRequest[]; assignments: MatchAssignment[]; promotedCount: number } {
  const nowMs = new Date(nowIso).getTime()
  let currentAssignments = [...assignments]
  let promotedCount = 0

  const nextRequests = requests.map((req) => {
    if (req.status !== 'open') return req
    const deadlineMs = new Date(req.confirmationDeadline).getTime()
    if (Number.isNaN(deadlineMs) || deadlineMs > nowMs) return req

    const activeOffer = currentAssignments.find(
      (a) => a.requestId === req.id && a.status === 'offered'
    )
    if (!activeOffer) {
      return { ...req, status: 'at_risk' as const }
    }

    const res = cancelAndPromoteBackup(req, currentAssignments, activeOffer.id, 'expired', nowIso)
    currentAssignments = res.assignments
    if (res.promotedAssignment) promotedCount += 1
    return res.request
  })

  return { requests: nextRequests, assignments: currentAssignments, promotedCount }
}
