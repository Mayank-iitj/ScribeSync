import { Volume2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { ExamRule } from '../types/domain'
import { VoiceInputButton } from './VoiceInputButton'

export interface RequestFormValues {
  examBody: string
  examName: string
  examDate: string
  startTime: string
  durationMins: number
  venue: string
  city: string
  area: string
  subject: string
  language: string
  notes: string
  institutionConfirmed: boolean
}

interface RequestFormProps {
  examRules: ExamRule[]
  defaultCity: string
  onSubmit: (values: RequestFormValues) => void
  onAnnounce: (msg: string) => void
}

export function RequestForm({ examRules, defaultCity, onSubmit, onAnnounce }: RequestFormProps) {
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('en-IN')
  const [reviewing, setReviewing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [values, setValues] = useState<RequestFormValues>({
    examBody: examRules[0]?.examBody ?? 'CBSE',
    examName: '',
    examDate: '2027-01-14',
    startTime: '10:00',
    durationMins: 180,
    venue: '',
    city: defaultCity || 'Pune',
    area: '',
    subject: '',
    language: 'English',
    notes: '',
    institutionConfirmed: false,
  })

  const selectedRule = examRules.find((r) => r.examBody === values.examBody)

  function updateField<K extends keyof RequestFormValues>(key: K, val: RequestFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: val }))
  }

  function handleReview(e: FormEvent) {
    e.preventDefault()
    if (!values.examName.trim() || !values.venue.trim() || !values.subject.trim()) {
      setError('Please complete exam name, venue, and subject before reviewing.')
      onAnnounce('Form error: exam name, venue, and subject are required.')
      return
    }
    if (!values.institutionConfirmed) {
      setError('Please confirm that you have checked scribe eligibility with your institution.')
      onAnnounce('Please confirm institution eligibility rules before continuing.')
      return
    }
    setError(null)
    setReviewing(true)
    onAnnounce('Read-back summary ready. Review your details and confirm submission.')
  }

  function speakSummary() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onAnnounce('Audio read-back is unavailable in this browser; please review the text summary.')
      return
    }
    const text = `Scribe request for ${values.examName}, ${values.examBody}, on ${values.examDate} at ${values.startTime}, venue ${values.venue} in ${values.city}, subject ${values.subject}, language ${values.language}.`
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = voiceLang
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    onAnnounce('Reading back your request summary aloud.')
  }

  if (reviewing) {
    return (
      <section
        aria-labelledby="readback-heading"
        className="rounded-xl border-2 border-blue-800 bg-white p-5 shadow-sm"
      >
        <h2 id="readback-heading" className="text-lg font-bold text-slate-900">
          Read-Back Confirmation
        </h2>
        <p className="mt-1 text-sm text-slate-700">
          Verify every detail before we match your primary and two standby volunteers.
        </p>

        <dl className="mt-4 grid gap-2 rounded-lg bg-slate-100 p-4 text-sm text-slate-900 sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Exam</dt>
            <dd>
              {values.examName} ({values.examBody})
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Date &amp; Time</dt>
            <dd>
              {values.examDate} at {values.startTime} ({values.durationMins} mins)
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Venue</dt>
            <dd>
              {values.venue}, {values.city} {values.area ? `(${values.area})` : ''}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Subject &amp; Language</dt>
            <dd>
              {values.subject} — {values.language}
            </dd>
          </div>
          {values.notes && (
            <div className="sm:col-span-2">
              <dt className="font-semibold">Notes</dt>
              <dd>{values.notes}</dd>
            </div>
          )}
        </dl>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={speakSummary}
            className="inline-flex items-center gap-2 rounded-lg border-2 border-slate-800 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            Read Aloud
          </button>
          <button
            type="button"
            onClick={() => setReviewing(false)}
            className="rounded-lg border-2 border-slate-700 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            Edit Details
          </button>
          <button
            type="button"
            onClick={() => {
              onSubmit(values)
              setReviewing(false)
              setValues((prev) => ({ ...prev, examName: '', venue: '', subject: '', notes: '' }))
            }}
            className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-900"
          >
            Confirm &amp; Find Scribe
          </button>
        </div>
      </section>
    )
  }

  return (
    <form
      onSubmit={handleReview}
      aria-labelledby="req-form-heading"
      className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="req-form-heading" className="text-lg font-bold text-slate-900">
          New Exam Scribe Request
        </h2>
        <div className="flex items-center gap-2">
          <label htmlFor="voice-lang" className="text-sm font-semibold text-slate-800">
            Voice Language:
          </label>
          <select
            id="voice-lang"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value as 'en-IN' | 'hi-IN')}
            className="rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="en-IN">English (India)</option>
            <option value="hi-IN">Hindi (हिन्दी)</option>
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 rounded-lg border-2 border-rose-700 bg-rose-50 p-3 text-sm font-semibold text-rose-950"
        >
          {error}
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="exam-body" className="block text-sm font-semibold text-slate-900">
            Exam Body
          </label>
          <select
            id="exam-body"
            value={values.examBody}
            onChange={(e) => updateField('examBody', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-400 bg-white px-3 py-2 text-slate-900"
          >
            {examRules.map((rule) => (
              <option key={rule.id} value={rule.examBody}>
                {rule.examBody}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="exam-name" className="block text-sm font-semibold text-slate-900">
            Exam Name
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="exam-name"
              type="text"
              required
              value={values.examName}
              onChange={(e) => updateField('examName', e.target.value)}
              placeholder="e.g. Class 12 Physics"
              className="w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
            <VoiceInputButton
              fieldLabel="Exam Name"
              voiceLang={voiceLang}
              onTranscript={(t) => updateField('examName', t)}
              onAnnounce={onAnnounce}
            />
          </div>
        </div>

        <div>
          <label htmlFor="exam-date" className="block text-sm font-semibold text-slate-900">
            Exam Date
          </label>
          <input
            id="exam-date"
            type="date"
            required
            value={values.examDate}
            onChange={(e) => updateField('examDate', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="start-time" className="block text-sm font-semibold text-slate-900">
              Start Time
            </label>
            <input
              id="start-time"
              type="time"
              required
              value={values.startTime}
              onChange={(e) => updateField('startTime', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="duration-mins" className="block text-sm font-semibold text-slate-900">
              Duration (mins)
            </label>
            <input
              id="duration-mins"
              type="number"
              min={30}
              max={480}
              value={values.durationMins}
              onChange={(e) => updateField('durationMins', Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="venue" className="block text-sm font-semibold text-slate-900">
            Exam Venue
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="venue"
              type="text"
              required
              value={values.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="e.g. Kendriya Vidyalaya Hall A"
              className="w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
            <VoiceInputButton
              fieldLabel="Venue"
              voiceLang={voiceLang}
              onTranscript={(t) => updateField('venue', t)}
              onAnnounce={onAnnounce}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="city" className="block text-sm font-semibold text-slate-900">
              City
            </label>
            <input
              id="city"
              type="text"
              required
              value={values.city}
              onChange={(e) => updateField('city', e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="area" className="block text-sm font-semibold text-slate-900">
              Area / Zone
            </label>
            <input
              id="area"
              type="text"
              value={values.area}
              onChange={(e) => updateField('area', e.target.value)}
              placeholder="Optional"
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
          </div>
        </div>

        <div>
          <label htmlFor="subject" className="block text-sm font-semibold text-slate-900">
            Subject
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="subject"
              type="text"
              required
              value={values.subject}
              onChange={(e) => updateField('subject', e.target.value)}
              placeholder="e.g. Physics"
              className="w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
            <VoiceInputButton
              fieldLabel="Subject"
              voiceLang={voiceLang}
              onTranscript={(t) => updateField('subject', t)}
              onAnnounce={onAnnounce}
            />
          </div>
        </div>

        <div>
          <label htmlFor="language" className="block text-sm font-semibold text-slate-900">
            Exam Language
          </label>
          <input
            id="language"
            type="text"
            required
            value={values.language}
            onChange={(e) => updateField('language', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="notes" className="block text-sm font-semibold text-slate-900">
            Accessibility &amp; Reading Notes
          </label>
          <div className="mt-1 flex gap-2">
            <textarea
              id="notes"
              rows={2}
              value={values.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="e.g. Need clear description of diagrams or slow Hindi dictation"
              className="w-full rounded-lg border border-slate-400 px-3 py-2 text-slate-900"
            />
            <VoiceInputButton
              fieldLabel="Notes"
              voiceLang={voiceLang}
              onTranscript={(t) => updateField('notes', t)}
              onAnnounce={onAnnounce}
            />
          </div>
        </div>
      </div>

      {selectedRule && (
        <div className="mt-4 rounded-lg border border-blue-300 bg-blue-50 p-3 text-sm text-slate-900">
          <p className="font-semibold">{selectedRule.examBody} Scribe Rule Note:</p>
          <p className="mt-1">{selectedRule.ruleSummary}</p>
          <a
            href={selectedRule.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block font-semibold text-blue-900 underline"
          >
            Official Source Link
          </a>
        </div>
      )}

      <div className="mt-4 flex items-start gap-3">
        <input
          id="inst-confirm"
          type="checkbox"
          checked={values.institutionConfirmed}
          onChange={(e) => updateField('institutionConfirmed', e.target.checked)}
          className="mt-1 h-5 w-5 shrink-0 rounded border-slate-600"
        />
        <label htmlFor="inst-confirm" className="text-sm text-slate-900">
          I have confirmed scribe eligibility requirements with my institution or exam centre. (No
          disability certificate upload is required here.)
        </label>
      </div>

      <div className="mt-5">
        <button
          type="submit"
          className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-900"
        >
          Review &amp; Read Back
        </button>
      </div>
    </form>
  )
}
