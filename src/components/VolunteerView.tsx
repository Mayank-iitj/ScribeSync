import { Check, Plus, Trash2, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { getVisibleProfileForViewer } from '../lib/rlsFilter'
import type { AvailabilitySlot, EducationLevel, MatchAssignment, Profile, ScribeRequest } from '../types/domain'
import { StatusBadge } from './StatusBadge'

interface VolunteerViewProps {
  volunteer: Profile
  allProfiles: Profile[]
  requests: ScribeRequest[]
  assignments: MatchAssignment[]
  onUpdateProfile: (updated: Profile) => void
  onAccept: (requestId: string, assignmentId: string) => void
  onDecline: (requestId: string, assignmentId: string) => void
  onCancelAccepted: (requestId: string, assignmentId: string) => void
}

export function VolunteerView({
  volunteer,
  allProfiles,
  requests,
  assignments,
  onUpdateProfile,
  onAccept,
  onDecline,
  onCancelAccepted,
}: VolunteerViewProps) {
  const [city, setCity] = useState(volunteer.city)
  const [area, setArea] = useState(volunteer.area ?? '')
  const [subjectsText, setSubjectsText] = useState(volunteer.subjects.join(', '))
  const [languagesText, setLanguagesText] = useState(volunteer.languages.join(', '))
  const [educationLevel, setEducationLevel] = useState<EducationLevel>(
    volunteer.educationLevel ?? 'undergraduate'
  )
  const [availability, setAvailability] = useState<AvailabilitySlot[]>(volunteer.availability)
  const [newAvailDate, setNewAvailDate] = useState('2027-01-20')
  const [newAvailWindow, setNewAvailWindow] = useState<AvailabilitySlot['window']>('full_day')
  const [savedNotice, setSavedNotice] = useState(false)

  const myAssignments = assignments.filter((a) => a.volunteerId === volunteer.id)

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault()
    onUpdateProfile({
      ...volunteer,
      city: city.trim(),
      area: area.trim(),
      educationLevel,
      availability,
      subjects: subjectsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      languages: languagesText
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean),
    })
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 3000)
  }

  function handleAddAvailability() {
    if (!newAvailDate) return
    const exists = availability.some(
      (s) => s.date === newAvailDate && s.window === newAvailWindow
    )
    if (!exists) {
      setAvailability((prev) => [...prev, { date: newAvailDate, window: newAvailWindow }])
    }
  }

  return (
    <div className="space-y-6">
      <section
        aria-labelledby="vol-offers-heading"
        className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="vol-offers-heading" className="text-xl font-bold text-slate-900">
            Your Scribe Assignments
          </h2>
          <span className="rounded-full bg-slate-200 px-3 py-1 text-sm font-semibold text-slate-900">
            {volunteer.verifiedAt ? 'Verified 18+ Volunteer' : 'Pending Coordinator Verification'}
          </span>
        </div>

        {myAssignments.length === 0 ? (
          <p className="mt-3 text-sm text-slate-700">
            No scribe offers yet. Keep your subjects, languages, and availability up to date below.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {myAssignments.map((assignment) => {
              const req = requests.find((r) => r.id === assignment.requestId)
              if (!req) return null
              const student = allProfiles.find((p) => p.id === req.studentId)
              const visibleStudent = student
                ? getVisibleProfileForViewer(volunteer, student, assignments, requests)
                : null

              return (
                <li
                  key={assignment.id}
                  className="rounded-lg border border-slate-300 bg-slate-50 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-slate-900">
                        {req.examName} ({req.examBody}) —{' '}
                        <span className="uppercase">{assignment.slotRole.replace('_', ' ')}</span>
                      </p>
                      <p className="text-sm text-slate-700">
                        {req.examDate} at {req.startTime} · {req.venue}, {req.city} · {req.subject} (
                        {req.language})
                      </p>
                    </div>
                    <StatusBadge status={assignment.status} />
                  </div>

                  <div className="mt-2 text-xs text-slate-700">
                    <span className="font-semibold">Why you matched:</span>{' '}
                    {assignment.matchReasons.join(' · ')}
                  </div>

                  {assignment.status === 'accepted' && visibleStudent && (
                    <div className="mt-3 rounded-lg border border-emerald-700 bg-emerald-50 p-3 text-sm text-emerald-950">
                      <p>
                        <strong>Student:</strong> {visibleStudent.displayName} ·{' '}
                        <strong>Contact:</strong> {visibleStudent.contactChannel}
                      </p>
                      <p className="mt-1 text-xs">
                        Reminder: Meet only at the exam venue ({req.venue}).
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {assignment.status === 'offered' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onAccept(req.id, assignment.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Accept Slot
                        </button>
                        <button
                          type="button"
                          onClick={() => onDecline(req.id, assignment.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-slate-700 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          Decline
                        </button>
                      </>
                    )}
                    {assignment.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => onCancelAccepted(req.id, assignment.id)}
                        className="rounded-lg border-2 border-rose-800 bg-white px-4 py-2 text-sm font-semibold text-rose-900 hover:bg-rose-50"
                      >
                        Cancel (Promotes BackupChain)
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <form
        onSubmit={handleSaveProfile}
        aria-labelledby="vol-profile-heading"
        className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm"
      >
        <h2 id="vol-profile-heading" className="text-lg font-bold text-slate-900">
          Volunteer Profile &amp; Preferences
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="vol-city" className="block text-sm font-semibold text-slate-900">
              City
            </label>
            <input
              id="vol-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="vol-area" className="block text-sm font-semibold text-slate-900">
              Area / Zone
            </label>
            <input
              id="vol-area"
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="vol-subjects" className="block text-sm font-semibold text-slate-900">
              Subjects (comma-separated)
            </label>
            <input
              id="vol-subjects"
              type="text"
              value={subjectsText}
              onChange={(e) => setSubjectsText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="vol-langs" className="block text-sm font-semibold text-slate-900">
              Languages (comma-separated)
            </label>
            <input
              id="vol-langs"
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-400 px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="vol-edu" className="block text-sm font-semibold text-slate-900">
              Education Level
            </label>
            <select
              id="vol-edu"
              value={educationLevel}
              onChange={(e) => setEducationLevel(e.target.value as EducationLevel)}
              className="mt-1 w-full rounded-lg border border-slate-400 bg-white px-3 py-2"
            >
              <option value="high_school">High School</option>
              <option value="undergraduate">Undergraduate</option>
              <option value="graduate">Graduate</option>
              <option value="postgraduate">Postgraduate</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        {/* Availability Date & Window Editor */}
        <div className="mt-5 border-t border-slate-200 pt-4">
          <p className="text-sm font-bold text-slate-900">Availability Dates</p>
          <div className="mt-2 flex flex-wrap items-end gap-2">
            <div>
              <label htmlFor="avail-date" className="block text-xs font-semibold text-slate-700">
                Date
              </label>
              <input
                id="avail-date"
                type="date"
                value={newAvailDate}
                onChange={(e) => setNewAvailDate(e.target.value)}
                className="mt-1 rounded-lg border border-slate-400 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="avail-window" className="block text-xs font-semibold text-slate-700">
                Time Window
              </label>
              <select
                id="avail-window"
                value={newAvailWindow}
                onChange={(e) => setNewAvailWindow(e.target.value as AvailabilitySlot['window'])}
                className="mt-1 rounded-lg border border-slate-400 bg-white px-3 py-2 text-sm"
              >
                <option value="morning">Morning (Before 12:00)</option>
                <option value="afternoon">Afternoon (12:00+)</option>
                <option value="full_day">Full Day</option>
              </select>
            </div>
            <button
              type="button"
              onClick={handleAddAvailability}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Slot
            </button>
          </div>

          <ul className="mt-3 flex flex-wrap gap-2">
            {availability.map((slot) => (
              <li
                key={`${slot.date}-${slot.window}`}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-900"
              >
                <span>
                  {slot.date} ({slot.window.replace('_', ' ')})
                </span>
                <button
                  type="button"
                  aria-label={`Remove availability ${slot.date} ${slot.window}`}
                  onClick={() =>
                    setAvailability((prev) =>
                      prev.filter((s) => !(s.date === slot.date && s.window === slot.window))
                    )
                  }
                  className="inline-flex min-h-[28px] items-center text-rose-800 hover:text-rose-950"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button
            type="submit"
            className="rounded-lg bg-blue-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-900"
          >
            Save Volunteer Profile
          </button>
          {savedNotice && (
            <span role="status" className="text-sm font-semibold text-emerald-800">
              Profile saved.
            </span>
          )}
        </div>
      </form>
    </div>
  )
}
