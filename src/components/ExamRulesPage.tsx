import { ExternalLink } from 'lucide-react'
import type { ExamRule } from '../types/domain'

interface ExamRulesPageProps {
  examRules: ExamRule[]
}

export function ExamRulesPage({ examRules }: ExamRulesPageProps) {
  return (
    <section aria-labelledby="rules-page-heading" className="space-y-5">
      <div>
        <h2 id="rules-page-heading" className="text-2xl font-bold text-slate-900">
          Exam-Body Scribe Eligibility Rules
        </h2>
        <p className="mt-1 text-sm text-slate-700">
          Eligibility rules differ between exam bodies. These settings are editable by
          coordinators and are never hard-coded. Always confirm the latest circular with your
          institution or exam centre.
        </p>
      </div>

      <ul className="space-y-4">
        {examRules.map((rule) => (
          <li key={rule.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-slate-900">{rule.examBody}</h3>
              <span className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800">
                Max Scribe Education: {rule.maxScribeEducation.replace('_', ' ')} ·{' '}
                {rule.sameSubjectAllowed ? 'Same-subject allowed' : 'Different subject required'}
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-700">{rule.ruleSummary}</p>
            <a
              href={rule.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-900 underline"
            >
              <span>Official Source</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
