import { Component, type ReactNode } from 'react'
import { Message } from './ui'

/** Keeps one broken page from blanking the whole app. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <Message
        title="Something went wrong on this page"
        actions={
          <a href="/" className="btn-primary">
            Back to the dashboard
          </a>
        }
      >
        Your progress is saved.
      </Message>
    )
  }
}
