import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected application error occurred.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, errorInfo);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      let friendlyMessage =
        'Something went wrong while communicating with the Luminary 2026 service.';
      try {
        const parsed = JSON.parse(this.state.errorMessage) as {
          error?: string;
          operationType?: string;
        };
        if (parsed.error) {
          friendlyMessage = `${parsed.error} (during ${parsed.operationType ?? 'operation'})`;
        }
      } catch {
        if (this.state.errorMessage) {
          friendlyMessage = this.state.errorMessage;
        }
      }

      return (
        <div className="min-h-screen bg-[#09090B] text-[#F5F2EB] flex items-center justify-center px-6">
          <div className="max-w-lg w-full border border-white/10 bg-[#131316] rounded-2xl p-8 space-y-5">
            <p className="text-xs font-mono tracking-wider text-[#D4A853]">
              LUMINARY 2026 · RECOVERY NOTICE
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#F5F2EB]">
              Unable to complete that request
            </h1>
            <p className="text-sm text-[#A19E95] leading-relaxed break-words">
              {friendlyMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-5 py-2.5 text-sm font-medium bg-[#D4A853] text-[#09090B] rounded-lg hover:bg-[#E5BE67] transition-colors whitespace-nowrap"
            >
              Return to Luminary 2026
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
