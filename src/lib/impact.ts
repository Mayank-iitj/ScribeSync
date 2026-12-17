import type { ImpactMetrics, MatchAssignment, Profile, ScribeRequest } from '../types/domain'

export function computeImpactMetrics(
  requests: ScribeRequest[],
  assignments: MatchAssignment[],
  profiles: Profile[]
): ImpactMetrics {
  const matched = requests.filter((r) => r.status === 'matched' || r.status === 'completed')

  const matchDurationsMins = matched
    .map((r) => {
      if (!r.matchedAt) return null
      const diffMs = new Date(r.matchedAt).getTime() - new Date(r.createdAt).getTime()
      return Number.isFinite(diffMs) && diffMs >= 0 ? Math.round(diffMs / 60000) : null
    })
    .filter((m): m is number => m !== null)
    .sort((a, b) => a - b)

  let medianTimeToMatchMins: number | null = null
  if (matchDurationsMins.length > 0) {
    const mid = Math.floor(matchDurationsMins.length / 2)
    medianTimeToMatchMins =
      matchDurationsMins.length % 2 === 0
        ? Math.round((matchDurationsMins[mid - 1] + matchDurationsMins[mid]) / 2)
        : matchDurationsMins[mid]
  }

  const backupsUsed = assignments.filter(
    (a) =>
      (a.slotRole === 'standby_1' || a.slotRole === 'standby_2') &&
      (a.status === 'offered' || a.status === 'accepted')
  ).length

  const activeVolunteers = profiles.filter(
    (p) => p.role === 'volunteer' && p.verifiedAt !== null && !p.isBlocked
  ).length

  return {
    totalRequests: requests.length,
    matchedRequests: matched.length,
    medianTimeToMatchMins,
    backupsUsed,
    activeVolunteers,
  }
}
