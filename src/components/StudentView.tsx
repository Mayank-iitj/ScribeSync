import { Download, ShieldAlert, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { downloadExamDayCard } from '../lib/examCard'
import { getVisibleProfileForViewer } from '../lib/rlsFilter'
import type { ExamRule, MatchAssignment, Profile, ScribeRequest } from '../types/domain'
import { BackupChainPipeline } from './BackupChainPipeline'
import { RequestForm, type RequestFormValues } from './RequestForm'
import { StatusBadge } from './StatusBadge'

interface StudentViewProps {
  student: Profile
  allProfiles: Profile[]
  requests: ScribeRequest[]
  assignments: MatchAssignment[]
  examRules: ExamRule[]
  isDemoMode: boolean
  onCreateRequest: (values: RequestFormValues) => void
  onSimulateCancellation: (requestId: string) => void
  onReportAndBlock: (targetUserId: string, reason: string) => void
  onAnnounce: (msg: string) => void
}

export function StudentView({
  student,
  allProfiles,
  requests,
  assignments,
  examRules,
  isDemoMode,
  onCreateRequest,
  onSimulateCancellation,
  onReportAndBlock,
  onAnnounce,
}: StudentViewProps) {
  const [reportTarget, setReportTarget] = useState<string | null>(null)
  const [reportReason, setReportReason] = useState('')

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-blue-300 bg-blue-50 p-4 text-sm text-blue-950">
        <strong>Safety &amp; Privacy Advisory:</strong> Always meet your scribe{' '}
        <strong>only at the official exam venue entrance</strong>. Contact details are hidden until
        a volunteer accepts your request.
      </div>

      <RequestForm
        examRules={examRules}
        defaultCity={student.city}
        onSubmit={onCreateRequest}
        onAnnounce={onAnnounce}
      />

      <section aria-labelledby="my-requests-heading" className="space-y-4">
        <h2 id="my-requests-heading" className="text-xl font-bold text-slate-900">
          My Scribe Requests &amp; BackupChain
        </h2>

        {requests.length === 0 ? (
          <div className="rounded-xl border border-slate-300 bg-white p-6 text-center text-slate-700">
            No scribe requests yet. Use the form above (keyboard or voice) to create your first
            request.
          </div>
        ) : (
          requests.map((req) => {
            const reqAssignments = assignments.filter((a) => a.requestId === req.id)
            const accepted = reqAssignments.find((a) => a.status === 'accepted')
            const acceptedVol = accepted
              ? allProfiles.find((p) => p.id === accepted.volunteerId)
              : undefined
            const visibleContact = acceptedVol
              ? getVisibleProfileForViewer(student, acceptedVol, assignments, requests)
              : null
            const activeOffer = reqAssignments.find(
              (a) => a.status === 'accepted' || a.status === 'offered'
            )

            return (
              <article
                key={req.id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {req.examName} ({req.examBody})
                    </h3>
                    <p className="text-sm text-slate-700">
                      {req.examDate} at {req.startTime} · {req.venue}, {req.city} · {req.subject} (
                      {req.language})
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <BackupChainPipeline
                  assignments={reqAssignments}
                  allProfiles={allProfiles}
                  confirmationDeadline={req.confirmationDeadline}
                  requestStatus={req.status}
                />

                {/* Post-acceptance contact & Exam-Day Card */}
                {accepted && acceptedVol && visibleContact && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-700 bg-emerald-50 p-4">
                    <div className="text-sm text-emerald-950">
                      <p className="flex items-center gap-1.5 font-bold">
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        Confirmed Scribe: {visibleContact.displayName}
                      </p>
                      <p className="mt-1">
                        Contact: <strong>{visibleContact.contactChannel}</strong> (Meet only at{' '}
                        {req.venue})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => downloadExamDayCard(req, student, acceptedVol)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900"
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        Download Exam-Day Card
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportTarget(acceptedVol.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-800 bg-white px-3 py-2 text-sm font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                        Report &amp; Block
                      </button>
                    </div>
                  </div>
                )}

                {isDemoMode && activeOffer && (
                  <div className="mt-4 border-t border-slate-200 pt-3">
                    <button
                      type="button"
                      onClick={() => onSimulateCancellation(req.id)}
                      className="rounded-lg border-2 border-amber-800 bg-amber-100 px-4 py-2 text-sm font-bold text-amber-950 hover:bg-amber-200"
                    >
                      Simulate Cancellation (Test BackupChain)
                    </button>
                  </div>
                )}

                {reportTarget && acceptedVol && reportTarget === acceptedVol.id && (
                  <div className="mt-3 rounded-lg border border-rose-700 bg-rose-50 p-3">
                    <label
                      htmlFor={`report-${req.id}`}
                      className="block text-sm font-semibold text-rose-950"
                    >
                      Reason for reporting &amp; blocking {acceptedVol.displayName}:
                    </label>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <input
                        id={`report-${req.id}`}
                        type="text"
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Describe issue"
                        className="flex-1 rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onReportAndBlock(acceptedVol.id, reportReason || 'Safety concern')
                          setReportTarget(null)
                          setReportReason('')
                        }}
                        className="rounded-lg bg-rose-800 px-4 py-2 text-sm font-bold text-white"
                      >
                        Submit Block
                      </button>
                    </div>
                  </div>
                )}
              </article>
            )
          })
        )}
      </section>
    </div>
  )
}
