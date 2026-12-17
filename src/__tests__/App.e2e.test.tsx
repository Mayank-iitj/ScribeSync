import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

describe('ScribeSync E2E flow', () => {
  beforeEach(() => {
    window.location.hash = ''
  })
  it('supports demo mode, request creation with read-back, cancellation, and BackupChain promotion', () => {
    render(<App />)

    // Landmarks present
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: /primary navigation/i })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()

    // Enter demo mode
    fireEvent.click(screen.getAllByRole('button', { name: /try the demo/i })[0])
    expect(screen.getByText(/demo mode active/i)).toBeInTheDocument()

    // Student sees existing matched request and BackupChain slots
    expect(screen.getByText(/physics paper i/i)).toBeInTheDocument()
    expect(screen.getAllByText(/aarav kulkarni/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/meera joshi/i)).toBeInTheDocument()

    // Simulate cancellation -> primary cancelled, standby_1 promoted to Offered
    fireEvent.click(screen.getByRole('button', { name: /simulate cancellation/i }))
    expect(screen.getByText(/awaiting confirmation/i)).toBeInTheDocument()
    expect(screen.getByText(/offered/i)).toBeInTheDocument()

    // Switch to Impact tab and verify live metrics
    fireEvent.click(screen.getByRole('button', { name: /impact/i }))
    expect(screen.getByText(/live community impact/i)).toBeInTheDocument()
    expect(screen.getByText(/backupchain promotions used/i)).toBeInTheDocument()
  })

  it('creates a new request with read-back confirmation and matches volunteers with reasons', () => {
    render(<App />)
    fireEvent.click(screen.getAllByRole('button', { name: /try the demo/i })[0])

    fireEvent.change(screen.getByLabelText(/^exam name$/i), {
      target: { value: 'Calculus Midterm' },
    })
    fireEvent.change(screen.getByLabelText(/exam venue/i), {
      target: { value: 'COEP Exam Hall 1' },
    })
    fireEvent.change(screen.getByLabelText(/^subject$/i), {
      target: { value: 'Mathematics' },
    })
    fireEvent.click(screen.getByLabelText(/confirmed scribe eligibility/i))

    fireEvent.click(screen.getByRole('button', { name: /review & read back/i }))
    expect(screen.getByRole('heading', { name: /read-back confirmation/i })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /confirm & find scribe/i }))
    expect(screen.getByText(/calculus midterm/i)).toBeInTheDocument()
  })

  it('routes from Landing Page to Exam Rules and Volunteer Availability Editor', () => {
    window.location.hash = ''
    render(<App />)

    // Route to Exam Rules from Landing Page
    fireEvent.click(screen.getAllByRole('button', { name: /^rules$/i })[0])
    expect(window.location.hash).toBe('#/rules')
    expect(screen.getByRole('heading', { name: /exam-body scribe eligibility rules/i })).toBeInTheDocument()

    // Route to Demo Volunteer and add availability slot
    fireEvent.click(screen.getByRole('button', { name: /try the demo/i }))
    fireEvent.click(screen.getByRole('button', { name: /^volunteer$/i }))
    expect(window.location.hash).toBe('#/demo/volunteer')

    fireEvent.change(screen.getByLabelText(/^date$/i), { target: { value: '2027-02-02' } })
    fireEvent.click(screen.getByRole('button', { name: /add slot/i }))
    expect(screen.getByText(/2027-02-02/i)).toBeInTheDocument()
  })

  it('enforces official academic email on sign up and allows valid .ac.in sign up', async () => {
    render(<App />)

    fireEvent.change(screen.getByLabelText(/official academic email/i), {
      target: { value: 'student@gmail.com' },
    })
    fireEvent.change(screen.getByLabelText(/display name/i), {
      target: { value: 'Asha' },
    })
    fireEvent.click(screen.getByLabelText(/18 years of age/i))
    fireEvent.click(screen.getByLabelText(/minimum data collection/i))
    fireEvent.click(screen.getByRole('button', { name: /continue to scribesync/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/official academic email/i)

    fireEvent.change(screen.getByLabelText(/official academic email/i), {
      target: { value: 'asha@iitb.ac.in' },
    })
    fireEvent.click(screen.getByRole('button', { name: /continue to scribesync/i }))

    expect(await screen.findByRole('heading', { name: /new exam scribe request/i })).toBeInTheDocument()
  })

  it('recovers gracefully from malformed pending profile in localStorage and supports Email OTP flow', async () => {
    localStorage.setItem('scribesync_pending_profile', '{not-valid-json')
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: /email otp/i }))
    fireEvent.change(screen.getByLabelText(/official academic email/i), {
      target: { value: 'student@iitb.ac.in' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send otp code/i }))

    expect(await screen.findByLabelText(/6-digit email otp/i)).toBeInTheDocument()
    localStorage.removeItem('scribesync_pending_profile')
  })
})
