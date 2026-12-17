import { describe, expect, it, vi } from 'vitest'
import { acceptAssignmentRemote, fetchAppSnapshot, mapProfileRow, mapRequestRow, type SyncClient } from '../amplifySync'

describe('Amplify Gen 3 Sync Adapter', () => {
  it('maps Postgres rows to domain types cleanly', () => {
    const profile = mapProfileRow({
      id: 'p1',
      user_id: 'uid-1',
      role: 'volunteer',
      display_name: 'Aarav',
      city: 'Pune',
      subjects: ['Physics'],
      languages: ['English'],
      is_18_plus: true,
      consent_at: '2027-01-01T00:00:00Z',
      reliability_score: 97,
    })
    expect(profile.id).toBe('uid-1')
    expect(profile.reliabilityScore).toBe(97)

    const req = mapRequestRow({
      id: 'r1',
      student_user_id: 'uid-2',
      exam_body: 'CBSE',
      exam_name: 'Physics',
      exam_date: '2027-01-14',
      start_time: '10:00:00',
      duration_mins: 180,
      venue: 'Hall A',
      city: 'Pune',
      subject: 'Physics',
      language: 'English',
      institution_confirmed: true,
      status: 'open',
      confirmation_deadline: '2027-01-13T10:00:00Z',
      created_at: '2027-01-05T10:00:00Z',
    })
    expect(req.startTime).toBe('10:00')
    expect(req.studentId).toBe('uid-2')
  })

  it('calls accept_assignment RPC and returns atomic result', async () => {
    const mockClient: SyncClient = {
      from: vi.fn(),
      rpc: vi.fn().mockResolvedValue({
        data: [{ accepted: true, message: 'Accepted' }],
        error: null,
      }),
      auth: {
        getSession: vi.fn(),
        signUp: { email: vi.fn() },
        signIn: { email: vi.fn() },
        signOut: vi.fn(),
      },
    }

    const res = await acceptAssignmentRemote('assign-1', mockClient)
    expect(mockClient.rpc).toHaveBeenCalledWith('accept_assignment', { p_assignment_id: 'assign-1' })
    expect(res).toEqual({ accepted: true, message: 'Accepted' })
  })

  it('skips private tables when signed out (prevents 401 polling)', async () => {
    const simpleChain = {
      select: vi.fn().mockResolvedValue({ data: [], error: null }),
    }
    const mockClient: SyncClient = {
      from: vi.fn(() => simpleChain),
      rpc: vi.fn(),
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        signUp: { email: vi.fn() },
        signIn: { email: vi.fn() },
        signOut: vi.fn(),
      },
    }

    const snap = await fetchAppSnapshot(mockClient)
    expect(mockClient.from).toHaveBeenCalledTimes(1)
    expect(mockClient.from).toHaveBeenCalledWith('exam_rules')
    expect(snap).toEqual({ examRules: [] })
  })

  it('fetches snapshot from Data API tables when authenticated', async () => {
    const chain = {
      select: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [], error: null }),
    }
    const simpleChain = {
      select: vi.fn().mockResolvedValue({ data: [], error: null }),
    }
    const mockClient: SyncClient = {
      from: vi.fn((table: string) => (table === 'scribe_requests' ? chain : simpleChain)),
      rpc: vi.fn(),
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: { user: { id: 'u1' } } } }),
        signUp: { email: vi.fn() },
        signIn: { email: vi.fn() },
        signOut: vi.fn(),
      },
    }

    const snap = await fetchAppSnapshot(mockClient)
    expect(snap).toEqual({
      examRules: [],
      profiles: [],
      requests: [],
      assignments: [],
      reports: [],
    })
  })
})
