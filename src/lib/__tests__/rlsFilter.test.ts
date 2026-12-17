import { describe, expect, it } from 'vitest'
import { createDemoSeedState } from '../../data/seedDemo'
import { getVisibleProfileForViewer, getVisibleRequestsForUser } from '../rlsFilter'

describe('RLS & Cross-User Data Isolation', () => {
  it('prevents one student from reading another student requests or private contact details', () => {
    const state = createDemoSeedState()
    const student1 = state.profiles.find((p) => p.id === 'demo-stu-1')!
    const student2 = state.profiles.find((p) => p.id === 'demo-stu-2')!

    const s1Requests = getVisibleRequestsForUser(student1, state.requests, state.assignments)
    expect(s1Requests.map((r) => r.id)).toEqual(['demo-req-1'])

    const s2Requests = getVisibleRequestsForUser(student2, state.requests, state.assignments)
    expect(s2Requests.map((r) => r.id)).toEqual(['demo-req-2'])

    const s1ReadingS2 = getVisibleProfileForViewer(student1, student2, state.assignments, state.requests)
    expect(s1ReadingS2).toBeNull()
  })

  it('reveals contact details between student and volunteer ONLY after acceptance', () => {
    const state = createDemoSeedState()
    const student1 = state.profiles.find((p) => p.id === 'demo-stu-1')!
    const primaryVol = state.profiles.find((p) => p.id === 'demo-vol-1')!
    const standbyVol = state.profiles.find((p) => p.id === 'demo-vol-2')!

    // Primary has accepted -> student can see primary's contactChannel
    const visiblePrimary = getVisibleProfileForViewer(
      student1,
      primaryVol,
      state.assignments,
      state.requests
    )
    expect(visiblePrimary?.contactChannel).toBe('+91-90000-11111 (Demo)')

    // Standby is only queued -> student CANNOT see standby's contactChannel
    const visibleStandby = getVisibleProfileForViewer(
      student1,
      standbyVol,
      state.assignments,
      state.requests
    )
    expect(visibleStandby).toBeNull()
  })
})
