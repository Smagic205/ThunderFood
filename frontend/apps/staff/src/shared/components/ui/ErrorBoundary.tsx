import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public override state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in staff component tree:', error, errorInfo);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.href = '/orders';
  };

  public override render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div style={{ minHeight: '360px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px' }}>
          <div className="card" style={{ maxWidth: '460px', width: '100%', padding: '28px', textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, margin: '0 auto 16px', borderRadius: '999px', background: '#fee2e2', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={26} />
            </div>
            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px' }}>Đã có lỗi xảy ra</h3>
            <p className="muted" style={{ fontSize: '14px', marginBottom: '20px' }}>
              Rất tiếc, đã có sự cố ngoài ý muốn khi hiển thị giao diện nhân viên. Vui lòng thử tải lại.
            </p>
            {import.meta.env.DEV && this.state.error && (
              <pre style={{ fontSize: '12px', background: '#fef2f2', color: '#b91c1c', padding: '10px', borderRadius: '8px', marginBottom: '20px', overflowX: 'auto', textAlign: 'left' }}>
                {this.state.error.message}
              </pre>
            )}
            <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-primary" onClick={this.handleReload}>
                <RefreshCw size={16} /> Tải lại trang
              </button>
              <button type="button" className="btn btn-ghost" onClick={this.handleGoHome}>
                <Home size={16} /> Về danh sách đơn
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
