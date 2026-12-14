import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

export interface SharedErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  homeHref?: string;
  homeLabel?: string;
  description?: string;
  scopeName?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class SharedErrorBoundary extends Component<SharedErrorBoundaryProps, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const scope = this.props.scopeName ? `${this.props.scopeName} ` : '';
    console.error(`Uncaught error in ${scope}component tree:`, error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = this.props.homeHref || '/';
  };

  public override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
      const description =
        this.props.description ||
        'Rất tiếc, đã có sự cố ngoài ý muốn khi hiển thị nội dung này. Vui lòng thử tải lại hoặc quay về trang chủ.';
      const homeLabel = this.props.homeLabel || 'Về trang chủ';

      return (
        <div style={{ minHeight: '360px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div
            className="card"
            style={{
              maxWidth: '460px',
              width: '100%',
              padding: '28px',
              textAlign: 'center',
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: '16px',
            }}
          >
            <div
              style={{
                width: 52,
                height: 52,
                margin: '0 auto 16px',
                borderRadius: '999px',
                background: '#fee2e2',
                color: '#dc2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <AlertTriangle size={26} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px', color: 'var(--ink)' }}>
              Đã có lỗi xảy ra
            </h3>
            <p className="muted" style={{ fontSize: '14px', marginBottom: '20px', color: 'var(--ink-2)' }}>
              {description}
            </p>
            {isDev && this.state.error && (
              <pre
                style={{
                  fontSize: '12px',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  padding: '10px',
                  borderRadius: '8px',
                  marginBottom: '20px',
                  overflowX: 'auto',
                  textAlign: 'left',
                }}
              >
                {this.state.error.message}
              </pre>
            )}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={this.handleReload}>
                <RefreshCw size={16} /> <span>Tải lại trang</span>
              </button>
              <button type="button" className="btn btn-ghost" onClick={this.handleGoHome}>
                <Home size={16} /> <span>{homeLabel}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
