import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] p-6">
          <div className="swiss-panel w-full max-w-md p-8 text-center">
            <AlertTriangle className="mx-auto h-9 w-9 text-[#8E2F28]" aria-hidden="true" />
            <p className="swiss-eyebrow mt-4 text-[#8E2F28]">Display Error</p>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#09090B]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#52525B]">
              We encountered an unexpected display error. Reloading the page usually resolves this.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="swiss-btn-primary mt-6 inline-flex min-h-[44px] items-center justify-center px-6 py-2.5 text-sm font-semibold"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
