import React from 'react';
import type { ForbiddenNoticeItem } from '@thunderfood/types';

export interface ForbiddenNoticeToastProps {
  notice: ForbiddenNoticeItem | null;
  onDismiss: () => void;
  tone?: 'dark' | 'light';
}

export const ForbiddenNoticeToast: React.FC<ForbiddenNoticeToastProps> = ({
  notice,
  onDismiss,
  tone = 'dark',
}) => {
  if (!notice) return null;

  const isDark = tone === 'dark';

  return (
    <div
      role="alert"
      aria-live="assertive"
      style={{
        position: 'fixed',
        right: 24,
        bottom: 24,
        zIndex: 10000,
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        maxWidth: 'min(440px, calc(100vw - 32px))',
        padding: '14px 16px',
        border: isDark ? '1px solid var(--admin-danger-border)' : '1px solid #d83c3c',
        borderRadius: 12,
        background: isDark ? '#35171b' : '#fff0ef',
        color: isDark ? '#fee2e2' : '#8f211d',
        boxShadow: isDark ? 'var(--admin-shadow-lg)' : 'var(--sh-2)',
      }}
    >
      <span style={{ flex: 1 }}>{notice.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Đóng thông báo"
        style={{ border: 0, background: 'transparent', color: 'inherit', fontSize: 20, cursor: 'pointer' }}
      >
        ×
      </button>
    </div>
  );
};
