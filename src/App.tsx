import { AlertTriangle, RefreshCw, RotateCcw, Trash2, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { CoordinatorView } from './components/CoordinatorView'
import { ExamRulesPage } from './components/ExamRulesPage'
import { ImpactView } from './components/ImpactView'
import { LandingPage } from './components/LandingPage'
import { type RequestFormValues } from './components/RequestForm'
import { SkeletonCard } from './components/SkeletonCard'
import { StudentView } from './components/StudentView'
import { VolunteerView } from './components/VolunteerView'
import { createDemoSeedState, type AppState } from './data/seedDemo'
import { getAcademicEmailError } from './lib/academicEmail'
import { getAmplifyBackend, isAmplifyBackendConfigured } from './lib/amplifyBackend'
import {
  acceptAssignmentRemote,
  cancelAndPromoteRemote,
  createRequestAndChainRemote,
  ensureProfileRemote,
  fetchAppSnapshot,
  fetchPublicExamRules,
  resendVerificationEmailRemote,
  sendEmailOtpRemote,
  signInRemote,
  signUpRemote,
  useVisibilityPolling,
  verifyEmailOtpRemote,
} from './lib/amplifySync'
import {
  acceptAssignmentAtomic,
  buildBackupChainAssignments,
  cancelAndPromoteBackup,
  sweepExpiredDeadlines,
} from './lib/backupChain'
import { computeImpactMetrics } from './lib/impact'
import { matchVolunteers } from './lib/matching'
import { ActionRateLimiter } from './lib/rateLimit'
import { getBlockedUserIds, getVisibleRequestsForUser } from './lib/rlsFilter'
import type { ExamRule, Profile, ScribeRequest, UserRole } from './types/domain'

type ActiveTab = 'workspace' | 'impact' | 'rules' | 'privacy'

const rateLimiter = new ActionRateLimiter(8, 60_000)

function parseHashRoute(): { tab: ActiveTab; demo: boolean; role?: UserRole } {
  if (typeof window === 'undefined') return { tab: 'workspace', demo: false }
  const h = window.location.hash.replace(/^#/, '')
  if (h === '/impact') return { tab: 'impact', demo: false }
  if (h === '/rules') return { tab: 'rules', demo: false }
  if (h === '/privacy') return { tab: 'privacy', demo: false }
  if (h === '/demo/volunteer') return { tab: 'workspace', demo: true, role: 'volunteer' }
  if (h === '/demo/coordinator') return { tab: 'workspace', demo: true, role: 'coordinator' }
  if (h === '/demo' || h === '/demo/student') {
    return { tab: 'workspace', demo: true, role: 'student' }
  }
  return { tab: 'workspace', demo: false }
}

function setHashRoute(path: string) {
  if (typeof window !== 'undefined' && window.location.hash !== `#${path}`) {
    window.location.hash = path
  }
}

const PENDING_PROFILE_KEY = 'scribesync_pending_profile'

interface PendingProfile {
  displayName?: string
  role?: UserRole
  city?: string
  email?: string
}

function readPendingProfile(): PendingProfile {
  if (typeof localStorage === 'undefined') return {}
  try {
    const raw = localStorage.getItem(PENDING_PROFILE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as PendingProfile | null
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    localStorage.removeItem(PENDING_PROFILE_KEY)
    return {}
  }
}

function clearPendingProfile() {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(PENDING_PROFILE_KEY)
  }
}

export function App() {
  const initialRoute = useMemo(() => parseHashRoute(), [])
  const [isDemoMode, setIsDemoMode] = useState(initialRoute.demo)
  const [demoState, setDemoState] = useState<AppState>(() => {
    const seed = createDemoSeedState()
    const swept = sweepExpiredDeadlines(seed.requests, seed.assignments)
    return { ...seed, requests: swept.requests, assignments: swept.assignments }
  })
  const [demoRole, setDemoRole] = useState<UserRole>(initialRoute.role ?? 'student')

  const [liveState, setLiveState] = useState<AppState>(() => ({
    profiles: [],
    examRules: createDemoSeedState().examRules,
    requests: [],
    assignments: [],
    reports: [],
  }))
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  // Sign-up / Sign-in form state
  const [authMode, setAuthMode] = useState<'signup' | 'signin' | 'otp'>('signup')
  const [authRole, setAuthRole] = useState<UserRole>('student')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [verificationPending, setVerificationPending] = useState(false)
  const [displayName, setDisplayName] = useState('')
  const [city, setCity] = useState('Pune')
  const [is18Plus, setIs18Plus] = useState(false)
  const [consentChecked, setConsentChecked] = useState(false)

  // UI reliability states
  const [activeTab, setActiveTab] = useState<ActiveTab>(initialRoute.tab)
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  )
  const [isLoading, setIsLoading] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const [errorBanner, setErrorBanner] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const backendReady = isAmplifyBackendConfigured()

  const syncLiveBackend = useCallback(async () => {
    if (!backendReady || isDemoMode || !currentUserId) return
    setIsSyncing(true)
    try {
      const snap = await fetchAppSnapshot()
      if (snap) {
        setLiveState((prev) => ({
          profiles: snap.profiles?.length ? snap.profiles : prev.profiles,
          examRules: snap.examRules?.length ? snap.examRules : prev.examRules,
          requests: snap.requests ?? prev.requests,
          assignments: snap.assignments ?? prev.assignments,
          reports: snap.reports ?? prev.reports,
        }))
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }))
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }, [backendReady, isDemoMode, currentUserId])

  // Poll private tables ONLY when authenticated (prevents 401 Unauthorized for anon visitors)
  useVisibilityPolling(
    backendReady && !isDemoMode && isOnline && Boolean(currentUserId),
    5000,
    syncLiveBackend
  )

    // On mount: load public exam_rules (anon-safe) and restore session if signed in
  useEffect(() => {
    const client = getAmplifyBackend()
    if (!client) return
    let cancelled = false

    void fetchPublicExamRules(client)
      .then((rules) => {
        if (!cancelled && rules?.length) {
          setLiveState((prev) => ({ ...prev, examRules: rules }))
        }
      })
      .catch(() => {
        // Non-fatal: fallback to bundled exam rules
      })

    void client.auth
      .getSession()
      .then(async ({ data }) => {
        const uid = data.session?.user?.id
        if (!uid || cancelled) return
        const pending = readPendingProfile()
        await ensureProfileRemote({ userId: uid, ...pending }, client)
        clearPendingProfile()
        if (!cancelled) {
          setCurrentUserId(uid)
        }
      })
      .catch(() => {
        // Non-fatal: user remains signed out
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!currentUserId || !backendReady || isDemoMode) return
    let cancelled = false
    void fetchAppSnapshot()
      .then((snap) => {
        if (cancelled || !snap) return
        setLiveState((prev) => ({
          profiles: snap.profiles?.length ? snap.profiles : prev.profiles,
          examRules: snap.examRules?.length ? snap.examRules : prev.examRules,
          requests: snap.requests ?? prev.requests,
          assignments: snap.assignments ?? prev.assignments,
          reports: snap.reports ?? prev.reports,
        }))
        setLastSyncedAt(
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        )
      })
      .catch((err) => {
        if (!cancelled) {
          setErrorBanner(err instanceof Error ? err.message : 'Unable to sync with backend.')
        }
      })
    return () => {
      cancelled = true
    }
  }, [currentUserId, backendReady, isDemoMode])

  useEffect(() => {
    const handleHashChange = () => {
      const next = parseHashRoute()
      setActiveTab(next.tab)
      if (next.demo) {
        setIsDemoMode(true)
        if (next.role) setDemoRole(next.role)
      }
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      setAnnouncement('Connection restored.')
    }
    const handleOffline = () => {
      setIsOnline(false)
      setAnnouncement('You are offline. Changes are paused until connection returns.')
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const state = isDemoMode ? demoState : liveState
  const setState = isDemoMode ? setDemoState : setLiveState

  const activeUser: Profile | null = useMemo(() => {
    if (isDemoMode) {
      if (demoRole === 'student') return demoState.profiles.find((p) => p.id === 'demo-stu-1') ?? null
      if (demoRole === 'volunteer') {
        return demoState.profiles.find((p) => p.id === 'demo-vol-1') ?? null
      }
      return demoState.profiles.find((p) => p.id === 'demo-coord-1') ?? null
    }
    return liveState.profiles.find((p) => p.id === currentUserId) ?? null
  }, [isDemoMode, demoRole, demoState.profiles, liveState.profiles, currentUserId])

  const impactMetrics = useMemo(
    () => computeImpactMetrics(state.requests, state.assignments, state.profiles),
    [state.requests, state.assignments, state.profiles]
  )

  function announce(msg: string) {
    setAnnouncement(msg)
  }

  async function handleSendOtp() {
    const emailError = getAcademicEmailError(email)
    if (emailError) {
      setErrorBanner(emailError)
      announce(emailError)
      return
    }
    setErrorBanner(null)
    if (backendReady) {
      try {
        const res = await sendEmailOtpRemote(email.trim().toLowerCase())
        if (res.error) {
          setErrorBanner(res.error)
          return
        }
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Failed to send OTP.')
        return
      }
    }
    setOtpSent(true)
    announce('One-time password sent to your academic email.')
  }

  async function handleResendVerification() {
    const emailError = getAcademicEmailError(email)
    if (emailError) {
      setErrorBanner(emailError)
      return
    }
    if (backendReady) {
      try {
        const res = await resendVerificationEmailRemote(email.trim().toLowerCase())
        if (res.error) {
          setErrorBanner(res.error)
          return
        }
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Failed to resend verification email.')
        return
      }
    }
    announce('Verification link re-sent to your official academic email.')
  }

  async function handleSignUp(e: FormEvent) {
    e.preventDefault()
    const emailError = getAcademicEmailError(email)
    if (emailError) {
      setErrorBanner(emailError)
      announce(emailError)
      return
    }
    if (authMode === 'otp') {
      if (!otpCode.trim()) {
        setErrorBanner('Please enter the 6-digit OTP sent to your academic email.')
        return
      }
      if (backendReady) {
        setIsLoading(true)
        try {
          const res = await verifyEmailOtpRemote(email.trim().toLowerCase(), otpCode.trim())
          if (res.error || !res.userId) {
            setErrorBanner(res.error || 'OTP verification failed.')
            return
          }
          await ensureProfileRemote({
            userId: res.userId,
            email: email.trim().toLowerCase(),
            displayName: displayName.trim() || undefined,
            role: authRole,
            city: city.trim() || 'Pune',
          })
          setErrorBanner(null)
          setCurrentUserId(res.userId)
          setHashRoute('/app')
          announce('Signed in via Email OTP.')
        } catch (err) {
          setErrorBanner(err instanceof Error ? err.message : 'OTP verification failed.')
        } finally {
          setIsLoading(false)
        }
        return
      }
      const existing = liveState.profiles.find(
        (p) => p.contactChannel?.toLowerCase() === email.trim().toLowerCase()
      )
      if (existing) {
        setErrorBanner(null)
        setCurrentUserId(existing.id)
        setHashRoute('/app')
        announce(`Signed in via OTP as ${existing.displayName}.`)
        return
      }
      setErrorBanner('Account not found locally. Please sign up first.')
      return
    }
    if (authMode === 'signin') {
      if (backendReady) {
        if (password.length < 8) {
          setErrorBanner('Password must be at least 8 characters.')
          return
        }
        setIsLoading(true)
        try {
          const res = await signInRemote(email.trim().toLowerCase(), password)
          if (res.error || !res.userId) {
            if (res.needsVerification) setVerificationPending(true)
            setErrorBanner(res.error || 'Sign in failed.')
            return
          }
          const pending = readPendingProfile()
          await ensureProfileRemote({
            userId: res.userId,
            email: email.trim().toLowerCase(),
            ...pending,
          })
          clearPendingProfile()
          setVerificationPending(false)
          setErrorBanner(null)
          setCurrentUserId(res.userId)
          setHashRoute('/app')
          announce('Signed in to ScribeSync.')
        } catch (err) {
          setErrorBanner(err instanceof Error ? err.message : 'Sign in failed.')
        } finally {
          setIsLoading(false)
        }
        return
      }
      const existing = liveState.profiles.find(
        (p) =>
          p.displayName.toLowerCase() === displayName.trim().toLowerCase() ||
          p.contactChannel?.toLowerCase() === email.trim().toLowerCase()
      )
      if (existing) {
        setErrorBanner(null)
        setCurrentUserId(existing.id)
        setHashRoute('/app')
        announce(`Signed in as ${existing.displayName}.`)
        return
      }
      setErrorBanner('Account not found locally. Please sign up first.')
      return
    }
    if (!displayName.trim()) {
      setErrorBanner('Please enter your name.')
      return
    }
    if (!is18Plus || !consentChecked) {
      setErrorBanner('You must confirm you are 18+ and accept the privacy notice.')
      return
    }
    setErrorBanner(null)
    setIsLoading(true)
    if (backendReady) {
      if (!email.trim() || password.length < 8) {
        setIsLoading(false)
        setErrorBanner('Please enter a valid email and an 8+ character password.')
        return
      }
      try {
        localStorage.setItem(
          PENDING_PROFILE_KEY,
          JSON.stringify({
            email: email.trim().toLowerCase(),
            displayName: displayName.trim(),
            role: authRole,
            city: city.trim() || 'Pune',
          })
        )
        const res = await signUpRemote({
          email: email.trim().toLowerCase(),
          password,
          displayName: displayName.trim(),
          role: authRole,
          city: city.trim() || 'Pune',
        })
        if (res.verificationRequired) {
          setVerificationPending(true)
          setErrorBanner(null)
          announce('Verification link sent to your official academic email.')
          return
        }
        if (res.error || !res.userId) {
          setErrorBanner(res.error || 'Sign up failed.')
          return
        }
        setCurrentUserId(res.userId)
        setHashRoute('/app')
        await syncLiveBackend()
        announce(`Signed up and signed in as ${displayName.trim()}.`)
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Sign up failed.')
      } finally {
        setIsLoading(false)
      }
      return
    }

    const newId = `user-${Date.now()}`
    const newProfile: Profile = {
      id: newId,
      authSub: `sub-${newId}`,
      role: authRole,
      displayName: displayName.trim(),
      city: city.trim() || 'Pune',
      contactChannel: email.trim() || undefined,
      educationLevel: authRole === 'volunteer' ? 'undergraduate' : undefined,
      subjects: authRole === 'volunteer' ? ['English', 'Physics'] : [],
      languages: ['English'],
      availability:
        authRole === 'volunteer' ? [{ date: '2027-01-14', window: 'full_day' }] : [],
      is18Plus: true,
      consentAt: new Date().toISOString(),
      verifiedAt: authRole === 'volunteer' ? null : new Date().toISOString(),
      reliabilityScore: 100,
      isBlocked: false,
    }
    setLiveState((prev) => ({ ...prev, profiles: [...prev.profiles, newProfile] }))
    setCurrentUserId(newId)
    setHashRoute('/app')
    setIsLoading(false)
    announce(`Signed in as ${newProfile.displayName} (${newProfile.role}).`)
  }

  function handleDeleteAccount() {
    if (!activeUser || isDemoMode) return
    setLiveState((prev) => ({
      ...prev,
      profiles: prev.profiles.filter((p) => p.id !== activeUser.id),
      requests: prev.requests.filter((r) => r.studentId !== activeUser.id),
      assignments: prev.assignments.filter((a) => a.volunteerId !== activeUser.id),
    }))
    setCurrentUserId(null)
    announce('Your account and associated data have been deleted.')
  }

  function handleCreateRequest(values: RequestFormValues) {
    if (!activeUser) return
    if (!rateLimiter.allow(`req:${activeUser.id}`)) {
      setErrorBanner('Rate limit reached. Please wait a minute before submitting another request.')
      return
    }
    setErrorBanner(null)

    const nowIso = new Date().toISOString()
    const newReq: ScribeRequest = {
      id: `req-${Date.now()}`,
      studentId: activeUser.id,
      examBody: values.examBody,
      examName: values.examName,
      examDate: values.examDate,
      startTime: values.startTime,
      durationMins: values.durationMins,
      venue: values.venue,
      city: values.city,
      area: values.area || undefined,
      subject: values.subject,
      language: values.language,
      notes: values.notes,
      institutionConfirmed: values.institutionConfirmed,
      status: 'open',
      confirmationDeadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      matchedAt: null,
      createdAt: nowIso,
    }

    const rule = state.examRules.find((r) => r.examBody === values.examBody)
    const blocked = getBlockedUserIds(activeUser.id, state.reports)
    const candidates = matchVolunteers(newReq, state.profiles, rule, blocked)
    const chain = buildBackupChainAssignments(newReq.id, candidates, nowIso)

    if (chain.length === 0) {
      newReq.status = 'at_risk'
    }

    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
      assignments: [...prev.assignments, ...chain],
    }))

    if (backendReady && !isDemoMode) {
      void createRequestAndChainRemote(newReq, chain).then((res) => {
        if (res.error) setErrorBanner(res.error)
        else void syncLiveBackend()
      })
    }

    announce(
      chain.length > 0
        ? `Request submitted. ${chain.length} volunteer(s) queued in BackupChain.`
        : 'Request submitted. No immediate match found; marked at-risk for coordinator.'
    )
  }

  function handleAccept(requestId: string, assignmentId: string) {
    if (!activeUser) return
    if (backendReady && !isDemoMode) {
      void acceptAssignmentRemote(assignmentId).then((res) => {
        if (!res.accepted) {
          setErrorBanner(res.message)
          announce(res.message)
        } else {
          setErrorBanner(null)
          announce('Slot accepted! Contact details are now visible.')
          void syncLiveBackend()
        }
      })
      return
    }
    setState((prev) => {
      const targetReq = prev.requests.find((r) => r.id === requestId)
      if (!targetReq) return prev
      const res = acceptAssignmentAtomic(targetReq, prev.assignments, assignmentId, activeUser.id)
      if (!res.accepted) {
        setErrorBanner(res.message)
        announce(res.message)
        return prev
      }
      setErrorBanner(null)
      announce('Slot accepted! Contact details are now visible.')
      return {
        ...prev,
        assignments: res.assignments,
        requests: prev.requests.map((r) => (r.id === requestId ? res.request : r)),
      }
    })
  }

  function handleDeclineOrCancel(
    requestId: string,
    assignmentId: string,
    reason: 'declined' | 'cancelled'
  ) {
    if (backendReady && !isDemoMode) {
      void cancelAndPromoteRemote(requestId, assignmentId, reason).then((res) => {
        if (res.error) setErrorBanner(res.error)
        else void syncLiveBackend()
      })
      return
    }
    setState((prev) => {
      const targetReq = prev.requests.find((r) => r.id === requestId)
      if (!targetReq) return prev
      const res = cancelAndPromoteBackup(targetReq, prev.assignments, assignmentId, reason)
      announce(
        res.promotedAssignment
          ? `BackupChain promoted ${res.promotedAssignment.slotRole.replace('_', ' ')} volunteer.`
          : 'No standby volunteers left. Request marked at-risk for coordinator.'
      )
      return {
        ...prev,
        assignments: res.assignments,
        requests: prev.requests.map((r) => (r.id === requestId ? res.request : r)),
      }
    })
  }

  function handleSimulateCancellation(requestId: string) {
    const activeSlot = state.assignments.find(
      (a) => a.requestId === requestId && (a.status === 'accepted' || a.status === 'offered')
    )
    if (!activeSlot) {
      announce('No active primary or standby volunteer to cancel for this request.')
      return
    }
    handleDeclineOrCancel(requestId, activeSlot.id, 'cancelled')
  }

  function handleVerifyVolunteer(volunteerId: string) {
    setState((prev) => ({
      ...prev,
      profiles: prev.profiles.map((p) =>
        p.id === volunteerId ? { ...p, verifiedAt: new Date().toISOString() } : p
      ),
    }))
    announce('Volunteer verified.')
  }

  function handleManualAssign(requestId: string, volunteerId: string) {
    const nowIso = new Date().toISOString()
    setState((prev) => ({
      ...prev,
      assignments: [
        ...prev.assignments,
        {
          id: `manual-${Date.now()}`,
          requestId,
          volunteerId,
          slotRole: 'primary',
          status: 'offered',
          matchReasons: ['Manually assigned by coordinator'],
          matchScore: 100,
          offeredAt: nowIso,
          respondedAt: null,
        },
      ],
      requests: prev.requests.map((r) => (r.id === requestId ? { ...r, status: 'open' } : r)),
    }))
    announce('Volunteer manually assigned and offered.')
  }

  function handleReportAndBlock(targetUserId: string, reason: string) {
    if (!activeUser) return
    setState((prev) => ({
      ...prev,
      reports: [
        ...prev.reports,
        {
          id: `rep-${Date.now()}`,
          reporterId: activeUser.id,
          targetUserId,
          reason,
          blockActive: true,
          createdAt: new Date().toISOString(),
        },
      ],
    }))
    announce('User reported and blocked from future matches.')
  }

  function handleUpdateExamRule(rule: ExamRule) {
    setState((prev) => ({
      ...prev,
      examRules: prev.examRules.map((r) => (r.id === rule.id ? rule : r)),
    }))
    announce(`Updated eligibility rule for ${rule.examBody}.`)
  }

  const visibleRequests = activeUser
    ? getVisibleRequestsForUser(activeUser, state.requests, state.assignments)
    : []

  if (activeTab === 'workspace' && !activeUser) {
    return (
      <>
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </div>
        <LandingPage
          onStartDemo={() => {
            setIsDemoMode(true)
            setErrorBanner(null)
            setHashRoute(`/demo/${demoRole}`)
            announce('Entered isolated demo mode.')
          }}
          onOpenImpact={() => {
            setActiveTab('impact')
            setHashRoute('/impact')
          }}
          onOpenRules={() => {
            setActiveTab('rules')
            setHashRoute('/rules')
          }}
          onOpenPrivacy={() => {
            setActiveTab('privacy')
            setHashRoute('/privacy')
          }}
          authMode={authMode}
          setAuthMode={setAuthMode}
          authRole={authRole}
          setAuthRole={setAuthRole}
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          otpCode={otpCode}
          setOtpCode={setOtpCode}
          otpSent={otpSent}
          verificationPending={verificationPending}
          onSendOtp={() => void handleSendOtp()}
          onResendVerification={() => void handleResendVerification()}
          displayName={displayName}
          setDisplayName={setDisplayName}
          city={city}
          setCity={setCity}
          is18Plus={is18Plus}
          setIs18Plus={setIs18Plus}
          consentChecked={consentChecked}
          setConsentChecked={setConsentChecked}
          errorBanner={errorBanner}
          onSignUp={handleSignUp}
        />
      </>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-900 focus:px-4 focus:py-2 focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Live region for screen-reader announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <header className="border-b border-slate-300 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-blue-950">ScribeSync</h1>
            <p className="text-xs font-medium text-slate-700">
              Accessible Exam Scribe Matching &amp; BackupChain
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {backendReady && !isDemoMode && (
              <button
                type="button"
                onClick={() => void syncLiveBackend()}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 tabular-nums"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{lastSyncedAt ? `Synced ${lastSyncedAt}` : 'Live Sync'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const nextDemo = !isDemoMode
                setIsDemoMode(nextDemo)
                setErrorBanner(null)
                setHashRoute(nextDemo ? `/demo/${demoRole}` : '/')
                announce(nextDemo ? 'Entered isolated demo mode.' : 'Exited demo mode.')
              }}
              className={`rounded-lg px-4 py-2 text-sm font-bold ${
                isDemoMode
                  ? 'border-2 border-amber-800 bg-amber-100 text-amber-950'
                  : 'bg-blue-800 text-white hover:bg-blue-900'
              }`}
            >
              {isDemoMode ? 'Exit Demo Mode' : 'Try the demo'}
            </button>

            {isDemoMode && (
              <button
                type="button"
                onClick={() => {
                  setDemoState(createDemoSeedState())
                  announce('Demo data reset to initial synthetic state.')
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-700 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset Demo
              </button>
            )}
          </div>
        </div>

        <nav
          aria-label="Primary navigation"
          className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-slate-200 px-4 py-2"
        >
          <div className="flex flex-wrap gap-2">
            {(['workspace', 'impact', 'rules', 'privacy'] as ActiveTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-current={activeTab === tab ? 'page' : undefined}
                onClick={() => {
                  setActiveTab(tab)
                  setHashRoute(tab === 'workspace' ? (isDemoMode ? `/demo/${demoRole}` : '/') : `/${tab}`)
                }}
                className={`rounded-lg px-4 py-2 text-sm font-bold capitalize ${
                  activeTab === tab
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                }`}
              >
                {tab === 'workspace' ? 'Dashboard' : tab === 'rules' ? 'Exam Rules' : tab}
              </button>
            ))}
          </div>

          {isDemoMode && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase text-amber-900">Demo View:</span>
              {(['student', 'volunteer', 'coordinator'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setDemoRole(role)
                    setActiveTab('workspace')
                    setHashRoute(`/demo/${role}`)
                    announce(`Switched demo view to ${role}.`)
                  }}
                  className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${
                    demoRole === role
                      ? 'bg-blue-800 text-white'
                      : 'border border-slate-400 bg-white text-slate-900'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
          )}
        </nav>
      </header>

      <main id="main-content" className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {!isOnline && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border-2 border-amber-800 bg-amber-100 p-4 text-sm font-semibold text-amber-950"
          >
            <WifiOff className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>You are offline. Live sync is paused until your connection returns.</span>
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-xl border-2 border-rose-800 bg-rose-50 p-4 text-sm font-semibold text-rose-950"
          >
            <span className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              {errorBanner}
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              className="rounded border border-rose-800 px-3 py-1 text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {isLoading && (
          <div role="status" aria-label="Loading ScribeSync data" className="space-y-4">
            <SkeletonCard />
          </div>
        )}

        {activeTab === 'impact' && <ImpactView metrics={impactMetrics} />}

        {activeTab === 'rules' && <ExamRulesPage examRules={state.examRules} />}

        {activeTab === 'privacy' && (
          <section
            aria-labelledby="privacy-heading"
            className="space-y-4 rounded-xl border border-slate-300 bg-white p-6 shadow-sm"
          >
            <h2 id="privacy-heading" className="text-2xl font-bold text-slate-900">
              Privacy, Safety &amp; Data Controls
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-sm text-slate-800">
              <li>
                <strong>Minimum data collection:</strong> We never ask for or store disability
                certificates.
              </li>
              <li>
                <strong>Row-Level Security (RLS):</strong> Postgres RLS isolates each user&apos;s
                requests and hides contact channels until a volunteer accepts.
              </li>
              <li>
                <strong>Venue-only meetings:</strong> Students and scribes are advised to meet only
                at the official exam venue entrance.
              </li>
              <li>
                <strong>18+ &amp; Consent:</strong> All accounts require 18+ attestation and
                explicit consent.
              </li>
            </ul>
            {activeUser && !isDemoMode && (
              <button
                type="button"
                onClick={handleDeleteAccount}
                className="inline-flex items-center gap-2 rounded-lg border-2 border-rose-800 bg-white px-4 py-2 text-sm font-bold text-rose-900 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Delete My Account &amp; Data
              </button>
            )}
          </section>
        )}

        {activeTab === 'workspace' && !activeUser && (
          <section
            aria-labelledby="auth-heading"
            className="mx-auto max-w-xl rounded-xl border border-slate-300 bg-white p-6 shadow-sm"
          >
            <h2 id="auth-heading" className="text-xl font-bold text-slate-900">
              Sign Up or Try the Demo
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              Create a role-based profile (18+) or click <strong>Try the demo</strong> above to
              explore Student, Volunteer, and Coordinator flows with synthetic data.
            </p>

            <form onSubmit={handleSignUp} className="mt-4 space-y-4">
              <div>
                <label htmlFor="auth-role" className="block text-sm font-semibold text-slate-900">
                  Role
                </label>
                <select
                  id="auth-role"
                  value={authRole}
                  onChange={(e) => setAuthRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded-lg border border-slate-400 bg-white px-3 py-2"
                >
                  <option value="student">Student (18+)</option>
                  <option value="volunteer">Volunteer Scribe (18+)</option>
                  <option value="coordinator">Coordinator (College / NGO)</option>
                </select>
              </div>
              <div>
                <label htmlFor="auth-name" className="block text-sm font-semibold text-slate-900">
                  Display Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2"
                />
              </div>
              <div>
                <label htmlFor="auth-city" className="block text-sm font-semibold text-slate-900">
                  City
                </label>
                <input
                  id="auth-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2"
                />
              </div>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={is18Plus}
                  onChange={(e) => setIs18Plus(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0"
                />
                <span>I confirm that I am 18 years of age or older.</span>
              </label>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0"
                />
                <span>
                  I consent to minimum data collection for scribe matching (no disability
                  certificates).
                </span>
              </label>
              <button
                type="submit"
                className="w-full rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-900"
              >
                Continue to ScribeSync
              </button>
            </form>
          </section>
        )}

        {activeTab === 'workspace' && activeUser && (
          <>
            {isDemoMode && (
              <div
                role="status"
                className="rounded-xl border border-amber-700 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950"
              >
                Demo Mode Active ({activeUser.displayName}) — Synthetic data only, isolated from
                real user accounts.
              </div>
            )}

            {activeUser.role === 'student' && (
              <StudentView
                student={activeUser}
                allProfiles={state.profiles}
                requests={visibleRequests}
                assignments={state.assignments}
                examRules={state.examRules}
                isDemoMode={isDemoMode}
                onCreateRequest={handleCreateRequest}
                onSimulateCancellation={handleSimulateCancellation}
                onReportAndBlock={handleReportAndBlock}
                onAnnounce={announce}
              />
            )}

            {activeUser.role === 'volunteer' && (
              <VolunteerView
                volunteer={activeUser}
                allProfiles={state.profiles}
                requests={visibleRequests}
                assignments={state.assignments}
                onUpdateProfile={(updated) =>
                  setState((prev) => ({
                    ...prev,
                    profiles: prev.profiles.map((p) => (p.id === updated.id ? updated : p)),
                  }))
                }
                onAccept={handleAccept}
                onDecline={(reqId, assId) => handleDeclineOrCancel(reqId, assId, 'declined')}
                onCancelAccepted={(reqId, assId) =>
                  handleDeclineOrCancel(reqId, assId, 'cancelled')
                }
              />
            )}

            {activeUser.role === 'coordinator' && (
              <CoordinatorView
                profiles={state.profiles}
                requests={visibleRequests}
                examRules={state.examRules}
                reports={state.reports}
                onVerifyVolunteer={handleVerifyVolunteer}
                onManualAssign={handleManualAssign}
                onUpdateExamRule={handleUpdateExamRule}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-300 bg-white py-6 text-center text-xs text-slate-700">
        ScribeSync · MIT License · Built for the AWS Amplify Your Ideas Hackathon (#social-good)
      </footer>
    </div>
  )
}

export default App
