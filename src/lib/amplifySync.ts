import { useEffect, useRef } from 'react'
import type { AppState } from '../data/seedDemo'
import type {
  AssignmentStatus,
  EducationLevel,
  ExamRule,
  MatchAssignment,
  Profile,
  ReportBlock,
  RequestStatus,
  ScribeRequest,
  SlotRole,
  UserRole,
} from '../types/domain'
import { getAmplifyBackend } from './amplifyBackend'

interface DbProfileRow {
  id: string
  user_id: string
  role: UserRole
  display_name: string
  city: string
  area?: string | null
  contact_channel?: string | null
  education_level?: EducationLevel | null
  subjects?: string[]
  languages?: string[]
  availability?: Profile['availability']
  is_18_plus: boolean
  consent_at: string
  verified_at?: string | null
  reliability_score?: number
  is_blocked?: boolean
}

interface DbExamRuleRow {
  id: string
  exam_body: string
  rule_summary: string
  max_scribe_education: ExamRule['maxScribeEducation']
  same_subject_allowed: boolean
  source_url: string
  updated_at: string
}

interface DbRequestRow {
  id: string
  student_user_id: string
  exam_body: string
  exam_name: string
  exam_date: string
  start_time: string
  duration_mins: number
  venue: string
  city: string
  area?: string | null
  subject: string
  language: string
  notes?: string | null
  institution_confirmed: boolean
  status: RequestStatus
  confirmation_deadline: string
  matched_at?: string | null
  created_at: string
}

interface DbAssignmentRow {
  id: string
  request_id: string
  volunteer_user_id: string
  slot_role: SlotRole
  status: AssignmentStatus
  match_reasons?: string[]
  match_score?: number
  offered_at?: string | null
  responded_at?: string | null
}

interface DbReportRow {
  id: string
  reporter_user_id: string
  target_user_id: string
  reason: string
  block_active: boolean
  created_at: string
}

export function mapProfileRow(row: DbProfileRow): Profile {
  return {
    id: row.user_id,
    authSub: row.user_id,
    role: row.role,
    displayName: row.display_name,
    city: row.city,
    area: row.area ?? undefined,
    contactChannel: row.contact_channel ?? undefined,
    educationLevel: row.education_level ?? undefined,
    subjects: row.subjects ?? [],
    languages: row.languages ?? [],
    availability: row.availability ?? [],
    is18Plus: row.is_18_plus,
    consentAt: row.consent_at,
    verifiedAt: row.verified_at ?? null,
    reliabilityScore: Number(row.reliability_score ?? 100),
    isBlocked: Boolean(row.is_blocked),
  }
}

export function mapExamRuleRow(row: DbExamRuleRow): ExamRule {
  return {
    id: row.id,
    examBody: row.exam_body,
    ruleSummary: row.rule_summary,
    maxScribeEducation: row.max_scribe_education,
    sameSubjectAllowed: row.same_subject_allowed,
    sourceUrl: row.source_url,
    updatedAt: row.updated_at,
  }
}

export function mapRequestRow(row: DbRequestRow): ScribeRequest {
  return {
    id: row.id,
    studentId: row.student_user_id,
    examBody: row.exam_body,
    examName: row.exam_name,
    examDate: row.exam_date,
    startTime: row.start_time.slice(0, 5),
    durationMins: row.duration_mins,
    venue: row.venue,
    city: row.city,
    area: row.area ?? undefined,
    subject: row.subject,
    language: row.language,
    notes: row.notes ?? '',
    institutionConfirmed: row.institution_confirmed,
    status: row.status,
    confirmationDeadline: row.confirmation_deadline,
    matchedAt: row.matched_at ?? null,
    createdAt: row.created_at,
  }
}

export function mapAssignmentRow(row: DbAssignmentRow): MatchAssignment {
  return {
    id: row.id,
    requestId: row.request_id,
    volunteerId: row.volunteer_user_id,
    slotRole: row.slot_role,
    status: row.status,
    matchReasons: Array.isArray(row.match_reasons) ? row.match_reasons : [],
    matchScore: Number(row.match_score ?? 0),
    offeredAt: row.offered_at ?? null,
    respondedAt: row.responded_at ?? null,
  }
}

export function mapReportRow(row: DbReportRow): ReportBlock {
  return {
    id: row.id,
    reporterId: row.reporter_user_id,
    targetUserId: row.target_user_id,
    reason: row.reason,
    blockActive: row.block_active,
    createdAt: row.created_at,
  }
}

export interface SyncClient {
  from: (table: string) => any
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ data: any; error: any }>
  auth: {
    getSession: () => PromiseLike<{ data: { session: { user: { id: string } } | null }; error?: any }>
    signUp: {
      email: (args: {
        email: string
        password: string
        name: string
        callbackURL?: string
      }) => PromiseLike<{ data: { user?: { id: string } | null; session?: { user: { id: string } } | null } | null; error: any }>
    }
    signIn: {
      email: (args: { email: string; password: string }) => PromiseLike<{ data: any; error: any }>
      emailOtp?: (args: { email: string; otp: string }) => PromiseLike<{ data: any; error: any }>
    }
    emailOtp?: {
      sendVerificationOtp: (args: { email: string }) => PromiseLike<{ data: any; error: any }>
    }
    resendVerificationEmail?: (args: { email: string; callbackURL?: string }) => PromiseLike<{ error: any }>
    signOut: () => PromiseLike<{ error: any }>
  }
}

export async function fetchPublicExamRules(
  client: SyncClient | null = getAmplifyBackend()
): Promise<ExamRule[] | null> {
  if (!client) return null
  const res = await client.from('exam_rules').select('*')
  if (res.error) return null
  return (res.data ?? []).map(mapExamRuleRow)
}

export async function fetchAppSnapshot(client: SyncClient | null = getAmplifyBackend()): Promise<Partial<AppState> | null> {
  if (!client) return null

  const sessionRes = await client.auth.getSession()
  if (!sessionRes.data.session) {
    const rules = await fetchPublicExamRules(client)
    return rules ? { examRules: rules } : null
  }

  const [rulesRes, profilesRes, reqsRes, assignRes, reportsRes] = await Promise.all([
    client.from('exam_rules').select('*'),
    client.from('profiles').select('*'),
    client.from('scribe_requests').select('*').order('created_at', { ascending: false }),
    client.from('match_assignments').select('*'),
    client.from('reports_blocks').select('*'),
  ])

  const firstError =
    rulesRes.error || profilesRes.error || reqsRes.error || assignRes.error || reportsRes.error
  if (firstError) {
    throw new Error(firstError.message || 'Failed to sync with Amplify Gen 3 backend')
  }

  return {
    examRules: (rulesRes.data ?? []).map(mapExamRuleRow),
    profiles: (profilesRes.data ?? []).map(mapProfileRow),
    requests: (reqsRes.data ?? []).map(mapRequestRow),
    assignments: (assignRes.data ?? []).map(mapAssignmentRow),
    reports: (reportsRes.data ?? []).map(mapReportRow),
  }
}

export async function acceptAssignmentRemote(
  assignmentId: string,
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ accepted: boolean; message: string }> {
  if (!client) {
    return { accepted: false, message: 'Amplify backend not configured' }
  }
  const { data, error } = await client.rpc('accept_assignment', { p_assignment_id: assignmentId })
  if (error) {
    return { accepted: false, message: error.message || 'Failed to accept assignment' }
  }
  const row = Array.isArray(data) ? data[0] : data
  return {
    accepted: Boolean(row?.accepted),
    message: String(row?.message ?? 'Updated'),
  }
}

export async function cancelAndPromoteRemote(
  requestId: string,
  assignmentId: string,
  newStatus: 'cancelled' | 'declined' | 'expired' = 'cancelled',
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ error: string | null }> {
  if (!client) return { error: null }
  const { error } = await client.rpc('cancel_and_promote_backup', {
    p_request_id: requestId,
    p_assignment_id: assignmentId,
    p_new_status: newStatus,
  })
  return { error: error ? error.message || 'Backup promotion failed' : null }
}

export async function ensureProfileRemote(
  params: {
    userId: string
    email?: string
    displayName?: string
    role?: UserRole
    city?: string
  },
  client: SyncClient | null = getAmplifyBackend()
): Promise<Profile | null> {
  if (!client) return null
  const existing = await client
    .from('profiles')
    .select('*')
    .eq('user_id', params.userId)
    .maybeSingle()

  if (existing.data) {
    return mapProfileRow(existing.data as DbProfileRow)
  }

  const role: UserRole = params.role ?? 'student'
  const displayName =
    params.displayName?.trim() || params.email?.split('@')[0] || 'Academic User'

  const { data, error } = await client
    .from('profiles')
    .insert({
      user_id: params.userId,
      role,
      display_name: displayName,
      academic_email: params.email?.trim().toLowerCase() ?? null,
      city: params.city?.trim() || 'Pune',
      education_level: role === 'volunteer' ? 'undergraduate' : null,
      subjects: role === 'volunteer' ? ['English', 'Physics'] : [],
      languages: ['English'],
      availability: role === 'volunteer' ? [{ date: '2027-01-14', window: 'full_day' }] : [],
      is_18_plus: true,
      verified_at: role === 'volunteer' ? null : new Date().toISOString(),
    })
    .select('*')
    .single()

  if (error || !data) return null
  return mapProfileRow(data as DbProfileRow)
}

export async function signUpRemote(
  params: {
    email: string
    password: string
    displayName: string
    role: UserRole
    city: string
  },
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ userId: string | null; verificationRequired?: boolean; error: string | null }> {
  if (!client) return { userId: null, error: null }
  const callbackURL = typeof window !== 'undefined' ? window.location.origin : undefined
  const signUpRes = await client.auth.signUp.email({
    email: params.email,
    password: params.password,
    name: params.displayName,
    callbackURL,
  })
  if (signUpRes.error) {
    return { userId: null, error: signUpRes.error.message || 'Sign up failed' }
  }

  // With requireEmailVerification: true, session is null until the user clicks the email link
  if (!signUpRes.data?.session) {
    return { userId: null, verificationRequired: true, error: null }
  }

  const sessionRes = await client.auth.getSession()
  const uid = sessionRes.data.session?.user?.id ?? null
  if (!uid) {
    return { userId: null, verificationRequired: true, error: null }
  }

  const { error: profileError } = await client.from('profiles').insert({
    user_id: uid,
    role: params.role,
    display_name: params.displayName,
    academic_email: params.email.trim().toLowerCase(),
    city: params.city,
    education_level: params.role === 'volunteer' ? 'undergraduate' : null,
    subjects: params.role === 'volunteer' ? ['English', 'Physics'] : [],
    languages: ['English'],
    availability: params.role === 'volunteer' ? [{ date: '2027-01-14', window: 'full_day' }] : [],
    is_18_plus: true,
    verified_at: params.role === 'volunteer' ? null : new Date().toISOString(),
  })
  if (profileError) {
    return { userId: null, error: profileError.message || 'Failed to create profile' }
  }
  return { userId: uid, error: null }
}

export async function signInRemote(
  email: string,
  password: string,
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ userId: string | null; needsVerification?: boolean; error: string | null }> {
  if (!client) return { userId: null, error: null }
  const res = await client.auth.signIn.email({ email, password })
  if (res.error) {
    const needsVerification = res.error.code === 'EMAIL_NOT_VERIFIED'
    return {
      userId: null,
      needsVerification,
      error: res.error.message || 'Invalid email or password',
    }
  }
  const sessionRes = await client.auth.getSession()
  return { userId: sessionRes.data.session?.user?.id ?? null, error: null }
}

export async function sendEmailOtpRemote(
  email: string,
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ error: string | null }> {
  if (!client?.auth.emailOtp) {
    return { error: null }
  }
  const res = await client.auth.emailOtp.sendVerificationOtp({ email })
  return { error: res.error ? res.error.message || 'Failed to send OTP' : null }
}

export async function verifyEmailOtpRemote(
  email: string,
  otp: string,
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ userId: string | null; error: string | null }> {
  if (!client?.auth.signIn.emailOtp) {
    return { userId: null, error: null }
  }
  const res = await client.auth.signIn.emailOtp({ email, otp })
  if (res.error) {
    return { userId: null, error: res.error.message || 'Invalid or expired OTP' }
  }
  const sessionRes = await client.auth.getSession()
  return { userId: sessionRes.data.session?.user?.id ?? null, error: null }
}

export async function resendVerificationEmailRemote(
  email: string,
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ error: string | null }> {
  if (!client?.auth.resendVerificationEmail) {
    return { error: null }
  }
  const callbackURL = typeof window !== 'undefined' ? window.location.origin : undefined
  const res = await client.auth.resendVerificationEmail({ email, callbackURL })
  return { error: res.error ? res.error.message || 'Failed to resend verification email' : null }
}

export async function createRequestAndChainRemote(
  request: ScribeRequest,
  assignments: MatchAssignment[],
  client: SyncClient | null = getAmplifyBackend()
): Promise<{ requestId: string; error: string | null }> {
  if (!client) return { requestId: request.id, error: null }
  const { data, error } = await client
    .from('scribe_requests')
    .insert({
      exam_body: request.examBody,
      exam_name: request.examName,
      exam_date: request.examDate,
      start_time: request.startTime,
      duration_mins: request.durationMins,
      venue: request.venue,
      city: request.city,
      area: request.area ?? '',
      subject: request.subject,
      language: request.language,
      notes: request.notes,
      institution_confirmed: request.institutionConfirmed,
      status: request.status,
      confirmation_deadline: request.confirmationDeadline,
    })
    .select('id')
    .single()

  if (error || !data?.id) {
    return { requestId: request.id, error: error?.message || 'Failed to save request' }
  }

  if (assignments.length > 0) {
    const { error: chainErr } = await client.from('match_assignments').insert(
      assignments.map((a) => ({
        request_id: data.id,
        volunteer_user_id: a.volunteerId,
        slot_role: a.slotRole,
        status: a.status,
        match_reasons: a.matchReasons,
        match_score: a.matchScore,
        offered_at: a.offeredAt,
      }))
    )
    if (chainErr) {
      return { requestId: data.id, error: chainErr.message || 'Failed to save BackupChain' }
    }
  }
  return { requestId: data.id, error: null }
}

/**
 * Visibility-aware polling hook for real-time updates on Amplify Gen 3.
 * Pauses when the tab is hidden and syncs immediately when returning to focus.
 */
export function useVisibilityPolling(
  enabled: boolean,
  intervalMs: number,
  onSync: () => Promise<void> | void
) {
  const savedSync = useRef(onSync)

  useEffect(() => {
    savedSync.current = onSync
  }, [onSync])

  useEffect(() => {
    if (!enabled) return

    let timer: ReturnType<typeof setInterval> | null = null

    const start = () => {
      if (timer) clearInterval(timer)
      timer = setInterval(() => {
        if (typeof document === 'undefined' || !document.hidden) {
          void savedSync.current()
        }
      }, intervalMs)
    }

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void savedSync.current()
      }
    }

    start()
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibility)
    }

    return () => {
      if (timer) clearInterval(timer)
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility)
      }
    }
  }, [enabled, intervalMs])
}
