import type { ReactNode } from 'react';
import { SharedErrorBoundary } from '@thunderfood/ui';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

export const ErrorBoundary = ({ children, fallback }: Props) => (
  <SharedErrorBoundary fallback={fallback} homeHref="/" homeLabel="Về trang chủ">
    {children}
  </SharedErrorBoundary>
);
