import React from 'react';
import { Loader2, Lock, Unlock } from 'lucide-react';
import type { StaffAccount } from '../types';

interface StaffStatusModalProps {
  staff: StaffAccount | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const StaffStatusModal: React.FC<StaffStatusModalProps> = ({
  staff,
  isSubmitting,
  onClose,
  onConfirm,
}) => {
  if (!staff) return null;

  const isActive = staff.status === 'ACTIVE';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(7, 11, 38, 0.75)',
        backdropFilter: 'blur(4px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={onClose}
    >
      <div
        className="card card-p"
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: 'var(--surface-1, #1e2238)',
          border: '1px solid var(--border, rgba(255, 255, 255, 0.15))',
          borderRadius: '16px',
          padding: '24px',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              borderRadius: '10px',
              backgroundColor: isActive ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
              color: isActive ? '#f87171' : '#34d399',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {isActive ? <Lock size={20} /> : <Unlock size={20} />}
          </div>
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#fff' }}>
              {isActive ? 'Tạm khóa nhân viên' : 'Kích hoạt lại nhân viên'}
            </h3>
            <span style={{ fontSize: '13px', color: 'var(--muted, #94a3b8)' }}>
              {staff.fullName} ({staff.email})
            </span>
          </div>
        </div>

        <p style={{ fontSize: '14px', color: '#cbd5e1', lineHeight: 1.5, margin: '0 0 24px 0' }}>
          {isActive
            ? 'Khi bị tạm khóa, nhân viên này sẽ không thể đăng nhập vào ứng dụng Staff và không được nhận gói giao hàng mới.'
            : 'Kích hoạt lại sẽ cho phép nhân viên tiếp tục đăng nhập và nhận xử lý đơn hàng bình thường.'}
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            className={isActive ? 'btn btn-ghost' : 'btn btn-primary'}
            style={{
              backgroundColor: isActive ? '#dc2626' : undefined,
              color: '#fff',
            }}
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Loader2 className="spin" size={16} />
            ) : isActive ? (
              'Xác nhận tạm khóa'
            ) : (
              'Xác nhận kích hoạt'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
