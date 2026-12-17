import { ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { ExamRule, Profile, ReportBlock, ScribeRequest } from '../types/domain'
import { StatusBadge } from './StatusBadge'

interface CoordinatorViewProps {
  profiles: Profile[]
  requests: ScribeRequest[]
  examRules: ExamRule[]
  reports: ReportBlock[]
  onVerifyVolunteer: (volunteerId: string) => void
  onManualAssign: (requestId: string, volunteerId: string) => void
  onUpdateExamRule: (rule: ExamRule) => void
}

export function CoordinatorView({
  profiles,
  requests,
  examRules,
  reports,
  onVerifyVolunteer,
  onManualAssign,
  onUpdateExamRule,
}: CoordinatorViewProps) {
  const pendingVolunteers = profiles.filter(
    (p) => p.role === 'volunteer' && p.verifiedAt === null
  )
  const verifiedVolunteers = profiles.filter(
    (p) => p.role === 'volunteer' && p.verifiedAt !== null && !p.isBlocked
  )
  const atRiskRequests = requests.filter((r) => r.status === 'at_risk' || r.status === 'open')
  const matchedCount = requests.filter((r) => r.status === 'matched' || r.status === 'completed').length
  const [selectedVolByReq, setSelectedVolByReq] = useState<Record<string, string>>({})

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-700">Pending Verifications</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {pendingVolunteers.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-700">At-Risk / Open</p>
          <p className="mt-1 text-2xl font-extrabold text-amber-900 tabular-nums">
            {atRiskRequests.length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-700">Confirmed Matches</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-900 tabular-nums">
            {matchedCount}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-700">Safety Reports</p>
          <p className="mt-1 text-2xl font-extrabold text-rose-900 tabular-nums">
            {reports.length}
          </p>
        </div>
      </div>

      <section
        aria-labelledby="coord-verify-heading"
        className="rounded-xl border border-slate-200 bg-white p-5"
      >
        <h2 id="coord-verify-heading" className="text-xl font-bold text-slate-900">
          Pending Volunteer Verification ({pendingVolunteers.length})
        </h2>
        {pendingVolunteers.length === 0 ? (
          <p className="mt-2 text-sm text-slate-700">All volunteers are verified.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {pendingVolunteers.map((vol) => (
              <li
                key={vol.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3"
              >
                <div className="text-sm">
                  <p className="font-bold text-slate-900">{vol.displayName}</p>
                  <p className="text-slate-700">
                    {vol.city} · {vol.educationLevel} · Subjects: {vol.subjects.join(', ')} ·
                    Languages: {vol.languages.join(', ')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onVerifyVolunteer(vol.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Verify Volunteer
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="coord-atrisk-heading"
        className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
      >
        <h2 id="coord-atrisk-heading" className="text-xl font-bold text-slate-900">
          At-Risk &amp; Unfilled Requests ({atRiskRequests.length})
        </h2>
        {atRiskRequests.length === 0 ? (
          <p className="mt-2 text-sm text-slate-700">No unfilled or at-risk requests right now.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {atRiskRequests.map((req) => (
              <li
                key={req.id}
                className="rounded-lg border border-slate-300 bg-slate-50 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-900">
                      {req.examName} ({req.examBody})
                    </p>
                    <p className="text-slate-700">
                      {req.examDate} at {req.startTime} · {req.venue}, {req.city} · {req.subject} (
                      {req.language})
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label htmlFor={`assign-${req.id}`} className="font-semibold text-slate-900">
                    Manual Assign:
                  </label>
                  <select
                    id={`assign-${req.id}`}
                    value={selectedVolByReq[req.id] ?? verifiedVolunteers[0]?.id ?? ''}
                    onChange={(e) =>
                      setSelectedVolByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                    }
                    className="rounded-lg border border-slate-400 bg-white px-3 py-2"
                  >
                    {verifiedVolunteers.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.displayName} ({v.city})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const vid = selectedVolByReq[req.id] ?? verifiedVolunteers[0]?.id
                      if (vid) onManualAssign(req.id, vid)
                    }}
                    className="rounded-lg bg-blue-800 px-4 py-2 font-bold text-white hover:bg-blue-900"
                  >
                    Assign &amp; Offer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        aria-labelledby="coord-rules-heading"
        className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
      >
        <h2 id="coord-rules-heading" className="text-xl font-bold text-slate-900">
          Editable Exam Eligibility Settings
        </h2>
        <ul className="mt-3 space-y-3">
          {examRules.map((rule) => (
            <li key={rule.id} className="rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{rule.examBody}</strong>
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={rule.sameSubjectAllowed}
                    onChange={(e) =>
                      onUpdateExamRule({
                        ...rule,
                        sameSubjectAllowed: e.target.checked,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="h-5 w-5"
                  />
                  Same-subject scribe allowed
                </label>
              </div>
              <p className="mt-1 text-slate-700">{rule.ruleSummary}</p>
              <a
                href={rule.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-block font-semibold text-blue-900 underline"
              >
                {rule.sourceUrl}
              </a>
            </li>
          ))}
        </ul>
      </section>

      {reports.length > 0 && (
        <section
          aria-labelledby="coord-reports-heading"
          className="rounded-xl border border-rose-700 bg-rose-50 p-5"
        >
          <h2 id="coord-reports-heading" className="text-lg font-bold text-rose-950">
            Safety Reports &amp; Blocks ({reports.length})
          </h2>
          <ul className="mt-2 list-disc pl-5 text-sm text-rose-950">
            {reports.map((rep) => (
              <li key={rep.id}>
                Target {rep.targetUserId}: {rep.reason} ({rep.createdAt})
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
