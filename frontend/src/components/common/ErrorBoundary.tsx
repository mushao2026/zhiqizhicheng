import React, { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    this.setState({ errorInfo });
    console.error('[ErrorBoundary] 捕获到错误:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-8">
          <div className="card p-10 max-w-lg w-full text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] bg-[#FF3B30]/10 text-[#FF3B30]">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-[#111827]">页面出现错误</h2>
            <p className="text-sm text-[#6B7280] max-w-md mx-auto">
              {this.state.error?.message || '发生了未知错误，请尝试刷新页面。'}
            </p>

            {import.meta.env.DEV && this.state.errorInfo && (
              <details className="w-full">
                <summary className="cursor-pointer text-xs text-[#9CA3AF] font-medium hover:text-[#6B7280] transition-colors">
                  查看详细堆栈信息
                </summary>
                <pre className="mt-3 p-4 bg-[#F5F7FA] rounded-[16px] text-xs text-[#6B7280] overflow-auto max-h-[200px] whitespace-pre-wrap border border-black/[0.04]">
                  {this.state.error?.stack}
                  {'\n\n'}
                  {this.state.errorInfo.componentStack}
                </pre>
              </details>
            )}

            <div className="flex gap-3 justify-center pt-2">
              <button
                onClick={this.handleReset}
                className="btn-tertiary text-sm"
              >
                重试
              </button>
              <button
                onClick={this.handleReload}
                className="btn-primary text-sm"
              >
                刷新页面
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
