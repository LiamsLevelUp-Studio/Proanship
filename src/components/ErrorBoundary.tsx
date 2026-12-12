import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F5F2EB] text-[#1C1917] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-stone-300 rounded-lg p-7 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#7F1D1D]">
              Proanship System Notice
            </p>
            <h1 className="font-display text-2xl font-bold text-stone-900">
              Unable to complete request
            </h1>
            <p className="text-sm text-stone-700 leading-relaxed">
              A permissions or connection issue interrupted this view. Please
              confirm you are signed in with the right account and try again.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#7F1D1D] hover:bg-[#691616] rounded-md transition-colors cursor-pointer"
            >
              Reload Proanship
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
