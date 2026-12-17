import type { EducationLevel, ExamRule, MatchCandidate, Profile, ScribeRequest } from '../types/domain'

const EDUCATION_RANK: Record<EducationLevel, number> = {
  high_school: 1,
  undergraduate: 2,
  graduate: 3,
  postgraduate: 4,
  other: 2,
}

function normalize(value: string): string {
  return value.trim().toLowerCase()
}

function getTimeWindow(startTime: string): 'morning' | 'afternoon' {
  const hour = Number.parseInt(startTime.split(':')[0] ?? '9', 10)
  return hour < 12 ? 'morning' : 'afternoon'
}

function isEducationEligible(
  volunteerLevel: EducationLevel | undefined,
  maxAllowed: ExamRule['maxScribeEducation']
): boolean {
  if (maxAllowed === 'any') return true
  if (!volunteerLevel) return false
  return EDUCATION_RANK[volunteerLevel] <= EDUCATION_RANK[maxAllowed]
}

/**
 * Deterministic, explainable matching engine.
 * Filters by eligibility, verification, date/availability, language, and city,
 * then ranks by subject fit, distance band, and reliability score.
 */
export function matchVolunteers(
  request: ScribeRequest,
  volunteers: Profile[],
  examRule?: ExamRule,
  blockedVolunteerIds: Set<string> = new Set()
): MatchCandidate[] {
  const reqCity = normalize(request.city)
  const reqArea = request.area ? normalize(request.area) : ''
  const reqLang = normalize(request.language)
  const reqSubject = normalize(request.subject)
  const reqWindow = getTimeWindow(request.startTime)

  const candidates: MatchCandidate[] = []

  for (const vol of volunteers) {
    if (vol.role !== 'volunteer') continue
    if (!vol.is18Plus) continue
    if (!vol.verifiedAt) continue
    if (vol.isBlocked || blockedVolunteerIds.has(vol.id)) continue

    // City filter
    if (normalize(vol.city) !== reqCity) continue

    // Language filter
    const hasLanguage = vol.languages.some((l) => normalize(l) === reqLang)
    if (!hasLanguage) continue

    // Date & time-window availability filter
    const hasAvailability = vol.availability.some(
      (slot) =>
        slot.date === request.examDate &&
        (slot.window === 'full_day' || slot.window === reqWindow)
    )
    if (!hasAvailability) continue

    // Exam-body eligibility rules (when configured)
    if (examRule) {
      if (!isEducationEligible(vol.educationLevel, examRule.maxScribeEducation)) {
        continue
      }
      if (!examRule.sameSubjectAllowed) {
        const hasSameSubject = vol.subjects.some((s) => normalize(s) === reqSubject)
        if (hasSameSubject) continue
      }
    }

    const reasons: string[] = []
    let score = 0

    // 1. Subject fit (0-40)
    const exactSubject = vol.subjects.some((s) => normalize(s) === reqSubject)
    if (exactSubject) {
      score += 40
      reasons.push(`Subject fit: ${request.subject}`)
    } else if (examRule && !examRule.sameSubjectAllowed) {
      score += 25
      reasons.push(`Eligible non-${request.subject} scribe per ${examRule.examBody} rule`)
    } else {
      score += 10
      reasons.push('General subject availability')
    }

    // 2. Distance band (15-30)
    const volArea = vol.area ? normalize(vol.area) : ''
    const sameArea = Boolean(reqArea && volArea && reqArea === volArea)
    const distanceBand: MatchCandidate['distanceBand'] = sameArea ? 'same_area' : 'same_city'
    if (sameArea) {
      score += 30
      reasons.push(`Nearby area (${vol.area})`)
    } else {
      score += 15
      reasons.push(`Same city (${vol.city})`)
    }

    // 3. Language & availability confirmation
    reasons.push(`Speaks ${request.language}`)
    reasons.push(`Available on ${request.examDate} (${reqWindow})`)

    // 4. Reliability score (0-30)
    const clampedReliability = Math.max(0, Math.min(100, vol.reliabilityScore))
    score += Math.round((clampedReliability / 100) * 30)
    reasons.push(`Reliability ${Math.round(clampedReliability)}%`)

    candidates.push({
      volunteer: vol,
      score: Math.round(score),
      reasons,
      distanceBand,
    })
  }

  return candidates.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (b.volunteer.reliabilityScore !== a.volunteer.reliabilityScore) {
      return b.volunteer.reliabilityScore - a.volunteer.reliabilityScore
    }
    return a.volunteer.id.localeCompare(b.volunteer.id)
  })
}
