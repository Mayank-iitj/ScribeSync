import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react'
import type { AssignmentStatus, RequestStatus } from '../types/domain'

const STATUS_META: Record<
  RequestStatus | AssignmentStatus,
  { label: string; classes: string; Icon: typeof CheckCircle2 }
> = {
  matched: {
    label: 'Matched',
    classes: 'bg-emerald-100 text-emerald-900 border-emerald-700',
    Icon: CheckCircle2,
  },
  accepted: {
    label: 'Accepted',
    classes: 'bg-emerald-100 text-emerald-900 border-emerald-700',
    Icon: CheckCircle2,
  },
  open: {
    label: 'Awaiting Confirmation',
    classes: 'bg-blue-100 text-blue-900 border-blue-700',
    Icon: Clock,
  },
  offered: {
    label: 'Offered',
    classes: 'bg-blue-100 text-blue-900 border-blue-700',
    Icon: Clock,
  },
  queued: {
    label: 'Standby Queued',
    classes: 'bg-slate-200 text-slate-900 border-slate-600',
    Icon: Clock,
  },
  at_risk: {
    label: 'At Risk — Needs Coordinator',
    classes: 'bg-amber-100 text-amber-950 border-amber-800',
    Icon: AlertTriangle,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-emerald-100 text-emerald-900 border-emerald-700',
    Icon: CheckCircle2,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-rose-100 text-rose-950 border-rose-800',
    Icon: XCircle,
  },
  declined: {
    label: 'Declined',
    classes: 'bg-rose-100 text-rose-950 border-rose-800',
    Icon: XCircle,
  },
  expired: {
    label: 'Deadline Missed',
    classes: 'bg-amber-100 text-amber-950 border-amber-800',
    Icon: AlertTriangle,
  },
}

export function StatusBadge({ status }: { status: RequestStatus | AssignmentStatus }) {
  const meta = STATUS_META[status]
  const Icon = meta.Icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${meta.classes}`}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}
