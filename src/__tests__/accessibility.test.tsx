import { fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { beforeEach, describe, expect, it } from 'vitest'
import App from '../App'

async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // color-contrast is not computed in jsdom without layout engine; checked via Tailwind high-contrast tokens
      'color-contrast': { enabled: false },
    },
  })
  expect(results.violations).toEqual([])
}

describe('WCAG 2.2 AA automated accessibility audit (axe-core)', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('has zero axe-core violations across Landing, Student, Volunteer, Coordinator, Impact, and Privacy views', async () => {
    const { container } = render(<App />)

    // 1. Landing / Sign-up view
    await expectNoA11yViolations(container)

    // 2. Demo Student view
    fireEvent.click(screen.getAllByRole('button', { name: /try the demo/i })[0])
    await expectNoA11yViolations(container)

    // 3. Demo Volunteer view
    fireEvent.click(screen.getByRole('button', { name: /^volunteer$/i }))
    await expectNoA11yViolations(container)

    // 4. Demo Coordinator view
    fireEvent.click(screen.getByRole('button', { name: /^coordinator$/i }))
    await expectNoA11yViolations(container)

    // 5. Impact view
    fireEvent.click(screen.getByRole('button', { name: /^impact$/i }))
    await expectNoA11yViolations(container)

    // 6. Exam Rules view
    fireEvent.click(screen.getByRole('button', { name: /^exam rules$/i }))
    await expectNoA11yViolations(container)

    // 7. Privacy view
    fireEvent.click(screen.getByRole('button', { name: /^privacy$/i }))
    await expectNoA11yViolations(container)
  }, 20_000)
})
