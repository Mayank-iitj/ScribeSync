const ACADEMIC_EMAIL_REGEX =
  /^[^\s@]+@[^\s@]+\.(edu(\.[a-z]{2})?|ac\.[a-z]{2}|ernet\.in|res\.in|nic\.in)$/i

export function isOfficialAcademicEmail(email: string): boolean {
  const trimmed = email.trim()
  if (!trimmed) return false
  return ACADEMIC_EMAIL_REGEX.test(trimmed)
}

export function getAcademicEmailError(email: string): string | null {
  if (!email.trim()) {
    return 'Official academic email is required.'
  }
  if (!isOfficialAcademicEmail(email)) {
    return 'Please use an official academic email (e.g. student@college.edu, name@university.ac.in, or name@institute.edu.in).'
  }
  return null
}
