import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kendala tak terduga.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendly = 'Maaf, halaman mengalami gangguan sementara. Silakan muat ulang halaman.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
        if (parsed.error && parsed.error.toLowerCase().includes('quota')) {
          friendly = 'Layanan sedang sibuk. Silakan coba muat ulang halaman beberapa saat lagi.';
        }
      } catch {
        // Keep generic message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-background px-6 py-16">
          <div className="max-w-md w-full bg-surface border border-border-warm rounded-3xl p-8 text-center">
            <h1 className="text-2xl font-bold text-ink mb-3">Ada Sedikit Kendala</h1>
            <p className="text-sm text-muted leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:bg-primary-hover transition-colors whitespace-nowrap"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
