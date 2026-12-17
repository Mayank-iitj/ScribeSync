import type { Profile, ScribeRequest } from '../types/domain'

export function buildExamDayCardText(
  request: ScribeRequest,
  student: Profile,
  scribe: Profile
): string {
  return [
    '========================================',
    '        SCRIBESYNC EXAM-DAY CARD        ',
    '========================================',
    `Exam:        ${request.examName} (${request.examBody})`,
    `Subject:     ${request.subject} | Language: ${request.language}`,
    `Date & Time: ${request.examDate} at ${request.startTime} (${request.durationMins} mins)`,
    `Venue:       ${request.venue}, ${request.city}`,
    '',
    `Student:     ${student.displayName}`,
    `Scribe:      ${scribe.displayName} (Verified 18+ Volunteer)`,
    `Contact:     ${scribe.contactChannel ?? 'Available in app'}`,
    '',
    'SAFETY ADVISORY:',
    '- Meet ONLY at the official exam venue entrance.',
    '- Do not share financial details or disability certificates.',
    '',
    'EXAM-DAY CHECKLIST:',
    '[ ] Arrive 45 minutes before exam start time',
    '[ ] Carry valid photo ID (Student & Scribe)',
    '[ ] Carry institution scribe approval letter',
    '[ ] Blue/black pens & water bottle',
    '========================================',
  ].join('\n')
}

export function downloadExamDayCard(
  request: ScribeRequest,
  student: Profile,
  scribe: Profile
): void {
  const text = buildExamDayCardText(request, student, scribe)
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `scribesync-exam-card-${request.examDate}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
