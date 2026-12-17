import type { MatchAssignment, Profile, ReportBlock, ScribeRequest } from '../types/domain'

/**
 * Mirrors Postgres RLS policies for client/test verification:
 * - A student can read only their own requests.
 * - A volunteer can read requests only when offered or accepted.
 * - A coordinator can read all requests.
 * - Contact details are revealed ONLY after an assignment is accepted.
 */
export function getVisibleRequestsForUser(
  viewer: Profile,
  requests: ScribeRequest[],
  assignments: MatchAssignment[]
): ScribeRequest[] {
  if (viewer.role === 'coordinator') {
    return requests
  }

  if (viewer.role === 'student') {
    return requests.filter((r) => r.studentId === viewer.id)
  }

  // Volunteer: only requests where they have an offered or accepted assignment
  const visibleRequestIds = new Set(
    assignments
      .filter(
        (a) =>
          a.volunteerId === viewer.id &&
          (a.status === 'offered' || a.status === 'accepted')
      )
      .map((a) => a.requestId)
  )

  return requests.filter((r) => visibleRequestIds.has(r.id))
}

/**
 * Returns a sanitized profile view respecting RLS & post-acceptance contact reveal.
 */
export function getVisibleProfileForViewer(
  viewer: Profile,
  target: Profile,
  assignments: MatchAssignment[],
  requests: ScribeRequest[]
): Partial<Profile> | null {
  if (viewer.id === target.id || viewer.role === 'coordinator') {
    return target
  }

  // Check if viewer and target share an ACCEPTED assignment
  const hasAcceptedMatch = assignments.some((a) => {
    if (a.status !== 'accepted') return false
    const req = requests.find((r) => r.id === a.requestId)
    if (!req) return false
    return (
      (a.volunteerId === viewer.id && req.studentId === target.id) ||
      (a.volunteerId === target.id && req.studentId === viewer.id)
    )
  })

  if (hasAcceptedMatch) {
    return {
      id: target.id,
      role: target.role,
      displayName: target.displayName,
      city: target.city,
      area: target.area,
      contactChannel: target.contactChannel,
    }
  }

  // Otherwise, private data (including contactChannel) is hidden
  return null
}

export function getBlockedUserIds(reporterId: string, reports: ReportBlock[]): Set<string> {
  return new Set(
    reports
      .filter((r) => r.reporterId === reporterId && r.blockActive)
      .map((r) => r.targetUserId)
  )
}
