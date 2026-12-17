import { ArrowRight, Clock } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { MatchAssignment, Profile } from '../types/domain'
import { StatusBadge } from './StatusBadge'

interface BackupChainPipelineProps {
  assignments: MatchAssignment[]
  allProfiles: Profile[]
  confirmationDeadline: string
  requestStatus: string
}

function formatCountdown(deadlineIso: string, nowMs: number): string {
  const diff = new Date(deadlineIso).getTime() - nowMs
  if (!Number.isFinite(diff)) return 'Deadline pending'
  if (diff <= 0) return 'Deadline elapsed — sweep ready'
  const totalMins = Math.floor(diff / 60_000)
  const hours = Math.floor(totalMins / 60)
  const mins = totalMins % 60
  if (hours >= 24) {
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h left`
  }
  return `${hours}h ${mins}m left`
}

export function BackupChainPipeline({
  assignments,
  allProfiles,
  confirmationDeadline,
  requestStatus,
}: BackupChainPipelineProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000)
    return () => clearInterval(id)
  }, [])

  if (assignments.length === 0) {
    return (
      <div className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
        No eligible volunteers matched yet. This request is flagged for manual coordinator
        assignment.
      </div>
    )
  }

  return (
    <div className="mt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold text-slate-900">
          BackupChain Pipeline (Primary + 2 Standby)
        </p>
        {requestStatus === 'open' && (
          <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-950 tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatCountdown(confirmationDeadline, nowMs)}
          </span>
        )}
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {assignments.map((slot, index) => {
          const vol = allProfiles.find((p) => p.id === slot.volunteerId)
          const isActive = slot.status === 'offered' || slot.status === 'accepted'
          return (
            <li
              key={slot.id}
              className={`relative rounded-lg border p-3.5 text-sm transition-colors duration-150 ${
                isActive
                  ? 'border-blue-700 bg-blue-50/40'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-slate-800">
                  <span>{slot.slotRole.replace('_', ' ')}</span>
                  {index < assignments.length - 1 && (
                    <ArrowRight className="hidden h-3.5 w-3.5 text-slate-500 sm:inline" aria-hidden="true" />
                  )}
                </span>
                <StatusBadge status={slot.status} />
              </div>

              <p className="mt-2 font-semibold text-slate-900">
                {vol?.displayName ?? 'Verified Volunteer'}
              </p>

              <div className="mt-1.5 flex items-center justify-between text-xs text-slate-700 tabular-nums">
                <span>Match score</span>
                <span className="font-bold text-slate-900">{slot.matchScore} / 100</span>
              </div>

              <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-slate-700">
                {slot.matchReasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
