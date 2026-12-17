import { Component, type ErrorInfo, type ReactNode } from 'react'
import { reportError } from '@/lib/reportError'

interface ErrorBoundaryProps {
  children: ReactNode
  /** Rendered instead of the children after a crash. `reset` tries to render them again. */
  fallback: (reset: () => void) => ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
}

/**
 * Catches rendering bugs so that one broken component shows a fallback
 * instead of a blank page. React only supports this with a class component.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, { componentStack: info.componentStack })
  }

  reset = () => this.setState({ hasError: false })

  render() {
    return this.state.hasError ? this.props.fallback(this.reset) : this.props.children
  }
}
