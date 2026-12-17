import type { ImpactMetrics } from '../types/domain'

export function ImpactView({ metrics }: { metrics: ImpactMetrics }) {
  const cards = [
    { label: 'Total Scribe Requests', value: String(metrics.totalRequests) },
    { label: 'Confirmed Matches', value: String(metrics.matchedRequests) },
    {
      label: 'Median Time to Match',
      value:
        metrics.medianTimeToMatchMins !== null ? `${metrics.medianTimeToMatchMins} mins` : '—',
    },
    { label: 'BackupChain Promotions Used', value: String(metrics.backupsUsed) },
    { label: 'Verified Active Volunteers', value: String(metrics.activeVolunteers) },
  ]

  return (
    <section aria-labelledby="impact-heading" className="space-y-4">
      <h2 id="impact-heading" className="text-2xl font-bold text-slate-900">
        Live Community Impact
      </h2>
      <p className="text-sm text-slate-700">
        Computed directly from active request, match, and BackupChain records.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-semibold text-slate-700">{card.label}</p>
            <p className="mt-2 text-3xl font-extrabold text-blue-900">{card.value}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
