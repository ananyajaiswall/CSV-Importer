'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertOctagon, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  message?: string;
}

/**
 * Top-level React error boundary. Catches render-time crashes anywhere in the
 * tree and shows a recoverable fallback instead of a white screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // In production this is where you'd forward to Sentry/LogRocket/etc.
    // eslint-disable-next-line no-console
    console.error('UI crash caught by ErrorBoundary:', error, info.componentStack);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, message: undefined });
  };

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    if (this.props.fallback) return this.props.fallback;

    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
        <div className="rounded-full bg-rose-100 p-3 text-rose-600">
          <AlertOctagon className="h-8 w-8" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Something went wrong</h2>
          <p className="mt-1 max-w-md text-sm text-gray-500">
            {this.state.message || 'An unexpected UI error occurred.'}
          </p>
        </div>
        <button
          onClick={this.handleReset}
          className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700"
        >
          <RotateCcw className="h-4 w-4" /> Try again
        </button>
      </div>
    );
  }
}
