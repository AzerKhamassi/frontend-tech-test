import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { reportError } from '@/lib/reportError'
import { CrashFallback } from '../CrashFallback'
import { ErrorBoundary } from '../ErrorBoundary'

jest.mock('@/lib/reportError')

let shouldThrow = true
function Unstable() {
  if (shouldThrow) throw new Error('Render bug')
  return <p>Tout va bien</p>
}

beforeEach(() => {
  shouldThrow = true
  // React logs caught render errors: keep the test output clean.
  jest.spyOn(console, 'error').mockImplementation(() => undefined)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('ErrorBoundary', () => {
  const renderBoundary = () =>
    render(
      <ErrorBoundary fallback={(reset) => <CrashFallback onRetry={reset} />}>
        <Unstable />
      </ErrorBoundary>,
    )

  it('shows a friendly fallback instead of crashing, and reports the error', () => {
    renderBoundary()

    expect(screen.getByRole('alert')).toHaveTextContent("Oups, quelque chose s'est mal passé")
    expect(screen.queryByText('Render bug')).not.toBeInTheDocument()
    expect(reportError).toHaveBeenCalledWith(expect.objectContaining({ message: 'Render bug' }), expect.any(Object))
  })

  it('renders the children again on retry', async () => {
    renderBoundary()

    shouldThrow = false
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

    expect(screen.getByText('Tout va bien')).toBeInTheDocument()
  })
})
