import { Check, Copy, Mic, ShieldCheck, Zap } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import type { UserRole } from '../types/domain'

interface LandingPageProps {
  onStartDemo: () => void
  onOpenImpact: () => void
  onOpenRules: () => void
  onOpenPrivacy: () => void
  authMode: 'signup' | 'signin' | 'otp'
  setAuthMode: (mode: 'signup' | 'signin' | 'otp') => void
  authRole: UserRole
  setAuthRole: (role: UserRole) => void
  email: string
  setEmail: (email: string) => void
  password: string
  setPassword: (password: string) => void
  otpCode: string
  setOtpCode: (otp: string) => void
  otpSent: boolean
  verificationPending: boolean
  onSendOtp: () => void
  onResendVerification: () => void
  displayName: string
  setDisplayName: (name: string) => void
  city: string
  setCity: (city: string) => void
  is18Plus: boolean
  setIs18Plus: (val: boolean) => void
  consentChecked: boolean
  setConsentChecked: (val: boolean) => void
  errorBanner: string | null
  onSignUp: (e: FormEvent) => void
}

const TICKER_ITEMS = [
  { label: 'BACKUPCHAIN DEPTH', value: '1 PRIMARY + 2 STANDBY', accent: 'text-violet-400' },
  { label: 'ACCESSIBILITY', value: 'WCAG 2.2 AA', accent: 'text-cyan-400' },
  { label: 'VOICE INPUT', value: 'EN-IN & HI-IN', accent: 'text-white' },
  { label: 'PRIVACY', value: 'ZERO CERT UPLOADS', accent: 'text-emerald-400' },
  { label: 'ISOLATION', value: 'POSTGRES RLS', accent: 'text-violet-400' },
  { label: 'INFRASTRUCTURE', value: 'AWS AMPLIFY GEN 3', accent: 'text-cyan-400' },
]

const CODE_SNIPPET = `// Atomic BackupChain lock in AWS Amplify Gen 3 Postgres
import { createClient } from '@aws-amplifygen3/backend-client-js';

const backend = createClient(AMPLIFY_BACKEND_URL, PUBLISHABLE_KEY);

// Prevents two volunteers from accepting the same slot at once
const { data, error } = await backend.rpc('accept_assignment', {
  p_assignment_id: assignmentId
});`

export function LandingPage({
  onStartDemo,
  onOpenImpact,
  onOpenRules,
  onOpenPrivacy,
  authMode,
  setAuthMode,
  authRole,
  setAuthRole,
  email,
  setEmail,
  password,
  setPassword,
  otpCode,
  setOtpCode,
  otpSent,
  verificationPending,
  onSendOtp,
  onResendVerification,
  displayName,
  setDisplayName,
  city,
  setCity,
  is18Plus,
  setIs18Plus,
  consentChecked,
  setConsentChecked,
  errorBanner,
  onSignUp,
}: LandingPageProps) {
  const [copied, setCopied] = useState(false)

  function handleCopyCode() {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(CODE_SNIPPET)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="relative min-h-screen bg-[#030303] text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-5 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-black"
      >
        Skip to main content
      </a>

      {/* Fixed Navigation Pill */}
      <header className="fixed left-1/2 top-6 z-40 w-[95%] max-w-[672px] -translate-x-1/2">
        <nav
          aria-label="Primary navigation"
          className="flex items-center justify-between gap-3 rounded-full border border-white/10 bg-[#0a0a0a]/70 px-4 py-2 backdrop-blur-md"
        >
          <a
            href="#hero"
            className="inline-flex items-center gap-2.5 px-2 text-xl text-white no-underline"
          >
            <span
              className="h-2.5 w-2.5 rounded-full bg-gradient-to-tr from-violet-500 to-cyan-400"
              aria-hidden="true"
            />
            <span className="font-serif-display text-2xl tracking-tight">ScribeSync</span>
          </a>

          <div className="hidden items-center gap-5 sm:flex">
            <a
              href="#features"
              className="inline-flex items-center text-xs font-medium uppercase tracking-wider text-neutral-400 transition-colors duration-200 hover:text-white"
            >
              Features
            </a>
            <a
              href="#backupchain"
              className="inline-flex items-center text-xs font-medium uppercase tracking-wider text-neutral-400 transition-colors duration-200 hover:text-white"
            >
              BackupChain
            </a>
            <button
              type="button"
              onClick={onOpenImpact}
              className="inline-flex items-center text-xs font-medium uppercase tracking-wider text-neutral-400 transition-colors duration-200 hover:text-white"
            >
              Impact
            </button>
            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center text-xs font-medium uppercase tracking-wider text-neutral-400 transition-colors duration-200 hover:text-white"
            >
              Rules
            </button>
          </div>

          <button
            type="button"
            onClick={onStartDemo}
            className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-black transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.03]"
          >
            Try the demo
          </button>
        </nav>
      </header>

      <main id="main-content" className="relative overflow-hidden">
        {/* Floating Ambient Orbs */}
        <div
          aria-hidden="true"
          className="synapse-orb-violet pointer-events-none absolute left-1/2 top-[-120px] h-[440px] w-[620px] -translate-x-1/2 rounded-full bg-violet-600/35 blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="synapse-orb-cyan pointer-events-none absolute left-[-100px] top-[260px] h-[340px] w-[340px] rounded-full bg-cyan-500/15 blur-[100px]"
        />

        {/* Hero Section */}
        <section
          id="hero"
          className="relative mx-auto flex max-w-5xl flex-col items-center px-4 pb-24 pt-40 text-center sm:pt-48"
        >
          <h1 className="synapse-fade-up font-serif-display text-6xl font-normal leading-[0.9] tracking-[-0.03em] text-white sm:text-8xl md:text-9xl">
            Verified exam scribes,{' '}
            <span className="synapse-shimmer italic">unbroken.</span>
          </h1>

          <p
            className="synapse-fade-up mt-8 max-w-2xl text-base font-light leading-relaxed text-neutral-400 sm:text-lg"
            style={{ animationDelay: '0.2s' }}
          >
            ScribeSync matches adult students (18+) with verified volunteer scribes using
            explainable rules—and protects every exam with <strong className="font-semibold text-white">BackupChain</strong>,
            holding one primary and two standby volunteers ready to step in.
          </p>

          <div
            className="synapse-fade-up mt-10 flex flex-wrap items-center justify-center gap-5"
            style={{ animationDelay: '0.4s' }}
          >
            <div className="synapse-shiny-btn">
              <button
                type="button"
                onClick={onStartDemo}
                className="relative z-10 rounded-full bg-[#0a0a0a] px-10 py-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-neutral-900"
              >
                Try the demo
              </button>
            </div>

            <a
              href="#signin"
              className="inline-flex items-center px-5 py-3 text-sm font-medium text-neutral-300 underline decoration-white/25 transition-colors duration-200 hover:text-white"
            >
              Sign Up / Sign In →
            </a>
          </div>
        </section>

        {/* Infinite Metrics Ticker */}
        <section
          aria-label="Platform capabilities ticker"
          className="relative h-[60px] overflow-hidden border-y border-white/5 bg-black/40"
        >
          <div className="synapse-ticker-track flex h-full items-center gap-12 px-6">
            {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
              <div key={idx} className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-neutral-500">
                  {item.label}
                </span>
                <span className={`font-mono text-sm font-semibold ${item.accent}`}>
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 3-Column Feature Grid */}
        <section id="features" aria-labelledby="features-heading" className="mx-auto max-w-6xl px-4 py-24">
          <div className="mb-14 text-center">
            <h2
              id="features-heading"
              className="font-serif-display text-4xl font-normal tracking-[-0.02em] text-white sm:text-6xl"
            >
              Built for high-stakes exam days
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base font-light text-neutral-400">
              Every detail—from English and Hindi voice dictation to atomic Postgres locking—is
              engineered so no student misses an exam.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <article className="group rounded-3xl border border-white/5 bg-white/[0.02] p-10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-3 hover:border-violet-500/40 hover:bg-white/[0.04] hover:shadow-[0_0_20px_-10px_rgba(139,92,246,0.4)]">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-400 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-3 group-hover:scale-110">
                <Zap className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display mt-6 text-3xl text-white">
                Atomic BackupChain
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                Each request queues 1 primary and 2 standby volunteers. Cancellations or missed
                deadlines atomically promote Standby 1, preventing simultaneous double-acceptance.
              </p>
            </article>

            <article className="group rounded-3xl border border-white/5 bg-white/[0.02] p-10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-3 hover:border-violet-500/40 hover:bg-white/[0.04] hover:shadow-[0_0_20px_-10px_rgba(139,92,246,0.4)]">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-3 group-hover:scale-110">
                <Mic className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display mt-6 text-3xl text-white">
                Voice &amp; WCAG 2.2 AA
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                Dictate exam details in English or Hindi with read-back confirmation before submit,
                full keyboard navigation, live-region announcements, and 44px+ touch targets.
              </p>
            </article>

            <article className="group rounded-3xl border border-white/5 bg-white/[0.02] p-10 transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-3 hover:border-violet-500/40 hover:bg-white/[0.04] hover:shadow-[0_0_20px_-10px_rgba(139,92,246,0.4)]">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:rotate-3 group-hover:scale-110">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="font-serif-display mt-6 text-3xl text-white">
                Privacy by Postgres RLS
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                Zero disability certificate uploads. Contact details stay hidden until acceptance,
                enforced by AWS Amplify Gen 3 Postgres Row-Level Security and venue-only advisories.
              </p>
            </article>
          </div>
        </section>

        {/* Code Integration Block */}
        <section id="backupchain" aria-labelledby="code-heading" className="mx-auto max-w-4xl px-4 pb-24">
          <div className="mb-8 text-center">
            <h2
              id="code-heading"
              className="font-serif-display text-4xl font-normal tracking-[-0.02em] text-white sm:text-5xl"
            >
              Race-safe matching on AWS Amplify Gen 3
            </h2>
          </div>

          <div className="overflow-hidden rounded-[24px] border border-white/10 bg-[#080808]/80 backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
              <div className="flex items-center gap-2" aria-hidden="true">
                <span className="h-3 w-3 rounded-full bg-rose-500/40" />
                <span className="h-3 w-3 rounded-full bg-amber-500/40" />
                <span className="h-3 w-3 rounded-full bg-emerald-500/40" />
              </div>
              <span className="font-mono text-xs text-neutral-400">
                src/lib/amplifySync.ts
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                aria-label="Copy BackupChain code snippet"
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-neutral-300 hover:bg-white/5 hover:text-white"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <pre className="overflow-x-auto p-6 font-mono text-xs leading-relaxed sm:text-sm">
              <code>
                <span className="text-neutral-500">
                  {'// Atomic BackupChain lock in AWS Amplify Gen 3 Postgres\n'}
                </span>
                <span className="text-violet-400">import</span>
                <span className="text-white">{' { createClient } '}</span>
                <span className="text-violet-400">from</span>{' '}
                <span className="text-emerald-400">
                  {"'@aws-amplifygen3/backend-client-js'"}
                </span>
                <span className="text-white">{';\n\n'}</span>
                <span className="text-violet-400">const</span>
                <span className="text-white">{' backend = '}</span>
                <span className="text-cyan-400">createClient</span>
                <span className="text-white">{'(AMPLIFY_BACKEND_URL, PUBLISHABLE_KEY);\n\n'}</span>
                <span className="text-neutral-500">
                  {'// Prevents two volunteers from accepting the same slot at once\n'}
                </span>
                <span className="text-violet-400">const</span>
                <span className="text-white">{' { data, error } = '}</span>
                <span className="text-violet-400">await</span>
                <span className="text-white">{' backend.'}</span>
                <span className="text-cyan-400">rpc</span>
                <span className="text-white">{'('}</span>
                <span className="text-emerald-400">{"'accept_assignment'"}</span>
                <span className="text-white">{', {\n  p_assignment_id: assignmentId\n});'}</span>
              </code>
            </pre>
          </div>
        </section>

        {/* Sign Up / Sign In Section */}
        <section id="signin" aria-labelledby="auth-heading" className="mx-auto max-w-xl px-4 pb-28">
          <div className="rounded-3xl border border-white/10 bg-[#0a0a0a]/70 p-8 backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="auth-heading" className="font-serif-display text-4xl text-white">
                {authMode === 'signup' ? 'Join ScribeSync' : 'Welcome Back'}
              </h2>
              <div className="inline-flex rounded-full border border-white/10 bg-[#030303] p-1">
                <button
                  type="button"
                  onClick={() => setAuthMode('signup')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    authMode === 'signup' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('signin')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    authMode === 'signin' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('otp')}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    authMode === 'otp' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  Email OTP
                </button>
              </div>
            </div>
            <p className="mt-2 text-sm text-neutral-400">
              {authMode === 'signup'
                ? 'Create a verified academic profile (18+) or click '
                : authMode === 'otp'
                  ? 'Sign in passwordlessly with a one-time code sent to your academic email, or click '
                  : 'Sign in with your verified academic email, or click '}
              <button
                type="button"
                onClick={onStartDemo}
                className="inline font-semibold text-cyan-400 underline"
              >
                Try the demo
              </button>{' '}
              to explore Student, Volunteer, and Coordinator dashboards immediately.
            </p>

            {verificationPending && (
              <div
                role="status"
                className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-950/60 p-3.5 text-sm text-emerald-100"
              >
                <p className="font-semibold">
                  Check your official academic inbox to verify your email address before signing in.
                </p>
                <button
                  type="button"
                  onClick={onResendVerification}
                  className="mt-2 inline-block text-xs font-bold text-cyan-300 underline"
                >
                  Resend verification email
                </button>
              </div>
            )}

            {errorBanner && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-sm font-medium text-rose-200"
              >
                {errorBanner}
              </div>
            )}

            <form onSubmit={onSignUp} className="mt-6 space-y-4">
              <div>
                <label htmlFor="auth-role" className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Role
                </label>
                <select
                  id="auth-role"
                  value={authRole}
                  onChange={(e) => setAuthRole(e.target.value as UserRole)}
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#030303] px-3.5 py-2.5 text-sm text-white"
                >
                  <option value="student">Student (18+)</option>
                  <option value="volunteer">Volunteer Scribe (18+)</option>
                  <option value="coordinator">Coordinator (College / NGO)</option>
                </select>
              </div>

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                  Official Academic Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  aria-describedby="auth-email-help"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.ac.in"
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#030303] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500"
                />
                <p id="auth-email-help" className="mt-1 text-xs text-neutral-400">
                  Only official institutional emails (.edu, .ac.in, .edu.in, .ac.uk, .ernet.in)
                  are accepted.
                </p>
              </div>

              {authMode !== 'otp' ? (
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="8+ characters"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#030303] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={onSendOtp}
                    className="w-full rounded-full border border-cyan-400/50 bg-cyan-950/40 px-4 py-2.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900/50"
                  >
                    {otpSent ? 'Resend OTP Code' : 'Send OTP Code to Academic Email'}
                  </button>
                  {otpSent && (
                    <div>
                      <label htmlFor="auth-otp" className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                        6-Digit Email OTP
                      </label>
                      <input
                        id="auth-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Enter 6-digit code"
                        className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#030303] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 tabular-nums"
                      />
                    </div>
                  )}
                </div>
              )}

              {authMode === 'signup' && (
                <>
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                      Display Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#030303] px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="auth-city" className="block text-xs font-semibold uppercase tracking-wider text-neutral-300">
                      City
                    </label>
                    <input
                      id="auth-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#030303] px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>

                  <label className="flex items-start gap-3 text-sm text-neutral-300">
                    <input
                      type="checkbox"
                      checked={is18Plus}
                      onChange={(e) => setIs18Plus(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-violet-500"
                    />
                    <span>I confirm that I am 18 years of age or older.</span>
                  </label>

                  <label className="flex items-start gap-3 text-sm text-neutral-300">
                    <input
                      type="checkbox"
                      checked={consentChecked}
                      onChange={(e) => setConsentChecked(e.target.checked)}
                      className="mt-1 h-5 w-5 shrink-0 accent-violet-500"
                    />
                    <span>
                      I consent to minimum data collection for scribe matching (no disability
                      certificates).
                    </span>
                  </label>
                </>
              )}

              <button
                type="submit"
                className="w-full rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-[1.01]"
              >
                Continue to ScribeSync
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#050505] px-4 py-14">
        <div className="mx-auto grid max-w-6xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-serif-display text-3xl text-white">ScribeSync</p>
            <p className="mt-2 text-xs leading-relaxed text-neutral-400">
              Accessible exam scribe matching and BackupChain redundancy on AWS Amplify Gen 3.
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Platform
            </p>
            <ul className="mt-3 space-y-1 text-sm text-neutral-300">
              <li>
                <a href="#features" className="inline-flex items-center hover:text-white">
                  Explainable Matching
                </a>
              </li>
              <li>
                <a href="#backupchain" className="inline-flex items-center hover:text-white">
                  BackupChain RPC
                </a>
              </li>
              <li>
                <button type="button" onClick={onOpenImpact} className="hover:text-white">
                  Live Impact
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenRules} className="hover:text-white">
                  Exam Rules
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Safety &amp; A11y
            </p>
            <ul className="mt-3 space-y-1 text-sm text-neutral-300">
              <li>
                <button type="button" onClick={onOpenPrivacy} className="hover:text-white">
                  Privacy &amp; RLS
                </button>
              </li>
              <li>
                <span className="inline-flex items-center text-neutral-400">
                  WCAG 2.2 AA Verified
                </span>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
              Hackathon
            </p>
            <p className="mt-3 text-sm text-neutral-400">
              AWS Amplify Your Ideas · Category #social-good · MIT License
            </p>
          </div>
        </div>

        <div className="mx-auto mt-10 flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-white/5 pt-6 text-xs text-neutral-500">
          <span>© 2026 ScribeSync Contributors · MIT License</span>
          <span className="inline-flex items-center gap-2 font-mono text-emerald-400">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            All Systems Operational
          </span>
        </div>
      </footer>
    </div>
  )
}
