import type { ReactNode } from 'react';
import { SharedErrorBoundary } from '@thunderfood/ui';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

export const ErrorBoundary = ({ children, fallback }: Props) => (
  <SharedErrorBoundary
    fallback={fallback}
    homeHref="/admin"
    homeLabel="Về Dashboard"
    scopeName="admin"
    description="Rất tiếc, đã có sự cố ngoài ý muốn khi hiển thị trang quản trị. Vui lòng thử tải lại."
  >
    {children}
  </SharedErrorBoundary>
);
