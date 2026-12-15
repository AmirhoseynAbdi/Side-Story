import React from 'react';
import { isDynamicImportError } from '../services/lazyWithRetry';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isChunkError: boolean;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  declare props: Readonly<ErrorBoundaryProps>;
  declare setState: (state: Partial<ErrorBoundaryState>) => void;
  state: ErrorBoundaryState;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '', isChunkError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const chunkErr = isDynamicImportError(error);
    let readable = error?.message || 'An unexpected error occurred.';
    if (chunkErr) {
      readable =
        'A studio or game module could not be loaded (often caused by a temporary connection drop or server refresh). Try again or reload the page.';
    } else {
      try {
        const parsed = JSON.parse(readable);
        if (parsed && typeof parsed.error === 'string') {
          readable = `${parsed.error}${parsed.path ? ` (${parsed.operationType} ${parsed.path})` : ''}`;
        }
      } catch {
        // keep raw message
      }
    }
    return { hasError: true, message: readable, isChunkError: chunkErr };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-[#120f0c] text-stone-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#1b1612] border border-white/10 p-6 space-y-4">
            <h1 className="text-xl font-serif font-semibold text-[#f4ead5]">
              {this.state.isChunkError ? 'Module refresh required' : 'Something went wrong'}
            </h1>
            <p className="text-xs text-stone-400 leading-relaxed break-words">
              {this.state.message}
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '', isChunkError: false });
                  window.location.reload();
                }}
                className="px-4 py-2.5 rounded-xl bg-[#dfb563] hover:bg-[#e5c67a] text-[#120f0c] text-xs font-semibold cursor-pointer transition-colors"
              >
                Reload Application
              </button>
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, message: '', isChunkError: false });
                }}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-stone-200 text-xs font-semibold cursor-pointer transition-colors"
              >
                Try Again
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
