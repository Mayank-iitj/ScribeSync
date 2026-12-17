import { describe, expect, it } from 'vitest'
import { getAcademicEmailError, isOfficialAcademicEmail } from '../academicEmail'

describe('Official Academic Email Validation', () => {
  it('accepts official academic domains (.edu, .ac.in, .edu.in, .ac.uk, .ernet.in)', () => {
    expect(isOfficialAcademicEmail('ananya@iitb.ac.in')).toBe(true)
    expect(isOfficialAcademicEmail('student@mit.edu')).toBe(true)
    expect(isOfficialAcademicEmail('scribe@oxford.ac.uk')).toBe(true)
    expect(isOfficialAcademicEmail('user@annauniv.edu.in')).toBe(true)
    expect(isOfficialAcademicEmail('faculty@iisc.ernet.in')).toBe(true)
    expect(getAcademicEmailError('ananya@iitb.ac.in')).toBeNull()
  })

  it('rejects personal or non-academic email domains', () => {
    expect(isOfficialAcademicEmail('user@gmail.com')).toBe(false)
    expect(isOfficialAcademicEmail('user@yahoo.com')).toBe(false)
    expect(isOfficialAcademicEmail('user@outlook.com')).toBe(false)
    expect(isOfficialAcademicEmail('invalid-email')).toBe(false)
    expect(getAcademicEmailError('user@gmail.com')).toMatch(/official academic email/i)
  })
})
