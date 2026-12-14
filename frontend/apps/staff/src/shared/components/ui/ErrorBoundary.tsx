import type { ReactNode } from 'react';
import { SharedErrorBoundary } from '@thunderfood/ui';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

export const ErrorBoundary = ({ children, fallback }: Props) => (
  <SharedErrorBoundary
    fallback={fallback}
    homeHref="/orders"
    homeLabel="Về danh sách đơn"
    scopeName="staff"
    description="Rất tiếc, đã có sự cố ngoài ý muốn khi hiển thị giao diện nhân viên. Vui lòng thử tải lại."
  >
    {children}
  </SharedErrorBoundary>
);
