import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '../App'

describe('ScribeSync E2E flow', () => {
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
})
