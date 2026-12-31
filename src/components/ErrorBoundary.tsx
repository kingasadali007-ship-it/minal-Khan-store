import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackDescription?: string;
  onReturnHome?: () => void;
  resetKey?: string | number;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public readonly props: ErrorBoundaryProps;
  public declare setState: (state: Partial<ErrorBoundaryState>) => void;
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.props = props;
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught an error:', error, info.componentStack);
  }

  public componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleHardReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render(): React.ReactNode {
    if (this.state.hasError) {
      const title = this.props.fallbackTitle || 'Something Went Wrong';
      const description =
        this.props.fallbackDescription ||
        'A display error prevented this view from loading. Your store data is safe — please try again or return to the storefront.';

      return (
        <div className="min-h-screen w-full bg-[#0A0A0A] text-[#faf7f2] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#D89682]/35 bg-[#111111] p-7 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-full border border-[#D89682]/40 bg-[#D89682]/10 flex items-center justify-center text-[#F5C7B8]">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-[#D89682]">
                MINAL KHAN
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#faf7f2]">
                {title}
              </h2>
              <p className="text-xs text-[#faf7f2]/70 leading-relaxed">{description}</p>
            </div>

            {this.state.errorMessage && (
              <div className="rounded-xl bg-[#0A0A0A] border border-white/10 px-3.5 py-2.5 text-[11px] text-[#F5C7B8]/90 text-left break-words">
                {this.state.errorMessage}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={this.handleReset}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#9E5B49] via-[#D89682] to-[#F5C7B8] text-[#0A0A0A] text-xs font-bold uppercase tracking-wider cursor-pointer hover:opacity-95 transition-opacity"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Try Again</span>
              </button>
              <button
                type="button"
                onClick={this.handleHardReload}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#D89682]/40 text-[#F5C7B8] text-xs font-semibold uppercase tracking-wider cursor-pointer hover:bg-[#D89682]/10 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Page</span>
              </button>
            </div>

            {this.props.onReturnHome && (
              <button
                type="button"
                onClick={this.props.onReturnHome}
                className="inline-flex items-center justify-center gap-1.5 text-[11px] font-semibold text-stone-400 hover:text-[#F5C7B8] transition-colors cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Return to Storefront</span>
              </button>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
