import React from 'react';
import { Check, Loader2, Shield, Truck, X, Zap } from 'lucide-react';
import type { StaffAccount } from '../types';

interface StaffRoleModalProps {
  staff: StaffAccount | null;
  selectedRole: 'STAFF' | 'ADMIN';
  isSubmitting: boolean;
  onSelectRole: (role: 'STAFF' | 'ADMIN') => void;
  onClose: () => void;
  onConfirm: () => void;
}

export const StaffRoleModal: React.FC<StaffRoleModalProps> = ({
  staff,
  selectedRole,
  isSubmitting,
  onSelectRole,
  onClose,
  onConfirm,
}) => {
  if (!staff) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(7, 11, 38, 0.75)',
        backdropFilter: 'blur(5px)',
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
          maxWidth: '480px',
          backgroundColor: 'var(--surface-1, #1e2238)',
          border: '1px solid var(--border, rgba(255, 255, 255, 0.15))',
          borderRadius: '20px',
          padding: '24px',
          boxShadow: '0 25px 50px rgba(0, 0, 0, 0.6)',
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                color: 'var(--c-blue, #60a5fa)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Shield size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#fff' }}>
                Phân quyền vai trò nội bộ
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)' }}>
                Điều chỉnh thẩm quyền nhân sự trong doanh nghiệp
              </span>
            </div>
          </div>
          <button className="ibtn" onClick={onClose} style={{ color: 'var(--muted, #94a3b8)' }}>
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            padding: '10px 14px',
            borderRadius: '8px',
            backgroundColor: 'rgba(255, 255, 255, 0.04)',
            marginBottom: '16px',
            fontSize: '13px',
          }}
        >
          <span style={{ color: 'var(--muted, #94a3b8)' }}>Nhân viên: </span>
          <b style={{ color: '#fff' }}>{staff.fullName}</b> ({staff.email})
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
          <div
            onClick={() => onSelectRole('STAFF')}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              border:
                selectedRole === 'STAFF'
                  ? '2px solid #3b82f6'
                  : '1px solid var(--border, rgba(255, 255, 255, 0.1))',
              backgroundColor:
                selectedRole === 'STAFF' ? 'rgba(59, 130, 246, 0.08)' : 'rgba(255, 255, 255, 0.03)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                color: '#60a5fa',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Truck size={18} />
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontWeight: 600,
                  color: '#fff',
                  fontSize: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>Nhân viên vận hành (STAFF)</span>
                {selectedRole === 'STAFF' && <Check size={16} color="#3b82f6" />}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
                Quyền duyệt đơn hàng, nhận gói và thực hiện giao hàng cho khách.
              </div>
            </div>
          </div>

          <div
            onClick={() => onSelectRole('ADMIN')}
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              border:
                selectedRole === 'ADMIN'
                  ? '2px solid #ef4444'
                  : '1px solid var(--border, rgba(255, 255, 255, 0.1))',
              backgroundColor:
                selectedRole === 'ADMIN' ? 'rgba(239, 68, 68, 0.08)' : 'rgba(255, 255, 255, 0.03)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                color: '#f87171',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Zap size={18} />
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontWeight: 600,
                  color: '#fff',
                  fontSize: '14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>Quản trị viên (ADMIN)</span>
                {selectedRole === 'ADMIN' && <Check size={16} color="#ef4444" />}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
                Thăng cấp lên quản trị: Toàn quyền cấu hình, tài chính và quản lý nhân sự.
              </div>
            </div>
          </div>
        </div>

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
            className="btn btn-primary"
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? <Loader2 className="spin" size={16} /> : 'Lưu vai trò'}
          </button>
        </div>
      </div>
    </div>
  );
};
