import React from 'react';
import { Clock, Loader2, Package, Percent, PhoneCall, Save, Truck } from 'lucide-react';
import { formatSettingsCurrency } from '../hooks/useAdminSettings';

interface SystemSettingsTabProps {
  formSettings: Record<string, string>;
  isLoading: boolean;
  isError: boolean;
  isSaving: boolean;
  onRetry: () => void;
  onSettingChange: (key: string, value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  padding: '9px 12px',
  borderRadius: '8px',
  background: 'rgba(255, 255, 255, 0.06)',
  border: '1px solid var(--border, rgba(255, 255, 255, 0.15))',
  color: '#fff',
  fontSize: '14px',
  fontWeight: 600,
};

export const SystemSettingsTab: React.FC<SystemSettingsTabProps> = ({
  formSettings,
  isLoading,
  isError,
  isSaving,
  onRetry,
  onSettingChange,
  onSubmit,
}) => {
  return (
    <div className="card card-p" style={{ maxWidth: '800px', backgroundColor: 'var(--surface-1, #1e2238)' }}>
      {isError ? (
        <div role="alert" style={{ marginBottom: '16px', color: 'var(--c-red)' }}>
          Không thể tải cấu hình hệ thống.{' '}
          <button type="button" className="tlink" onClick={onRetry}>
            Thử lại
          </button>
        </div>
      ) : isLoading ? (
        <p className="muted" style={{ marginBottom: '16px' }}>
          Đang tải cấu hình hệ thống…
        </p>
      ) : null}

      <form onSubmit={onSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
            paddingBottom: '16px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600, color: '#fff' }}>
              Thông số vận hành cốt lõi
            </h3>
            <span style={{ fontSize: '13px', color: 'var(--muted, #94a3b8)' }}>
              Các thông số này sẽ trực tiếp ảnh hưởng đến thuật toán gom đơn và tính phí khách hàng
            </span>
          </div>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSaving || isLoading || isError}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            {isSaving ? <Loader2 className="spin" size={16} /> : <Save size={16} />}
            <span>Lưu cấu hình</span>
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: '16px', alignItems: 'center' }}>
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#fff',
              }}
            >
              <Percent size={16} style={{ color: 'var(--c-blue, #60a5fa)' }} />
              Ngưỡng miễn phí vận chuyển (FREESHIP_THRESHOLD)
            </label>
            <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
              Đơn hàng có tổng tiền món đạt ngưỡng này sẽ được miễn phí tiền giao hàng
            </div>
          </div>
          <div>
            <input
              type="number"
              step="10000"
              min="0"
              value={formSettings.FREESHIP_THRESHOLD ?? ''}
              onChange={(e) => onSettingChange('FREESHIP_THRESHOLD', e.target.value)}
              style={INPUT_STYLE}
            />
            <div style={{ fontSize: '12px', color: '#34d399', textAlign: 'right', marginTop: '4px' }}>
              {formSettings.FREESHIP_THRESHOLD ? formatSettingsCurrency(formSettings.FREESHIP_THRESHOLD) : ''}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 240px',
            gap: '16px',
            alignItems: 'center',
            borderTop: '1px solid var(--border, rgba(255, 255, 255, 0.06))',
            paddingTop: '16px',
          }}
        >
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#fff',
              }}
            >
              <Package size={16} style={{ color: 'var(--c-amber, #fbbf24)' }} />
              Số đơn tối đa / Gói hàng (MAX_ORDERS_PER_PACKAGE)
            </label>
            <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
              Số đơn hàng tối đa hệ thống tự động gom vào một gói để phân bổ cho shipper
            </div>
          </div>
          <input
            type="number"
            min="1"
            max="10"
            value={formSettings.MAX_ORDERS_PER_PACKAGE ?? ''}
            onChange={(e) => onSettingChange('MAX_ORDERS_PER_PACKAGE', e.target.value)}
            style={INPUT_STYLE}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 240px',
            gap: '16px',
            alignItems: 'center',
            borderTop: '1px solid var(--border, rgba(255, 255, 255, 0.06))',
            paddingTop: '16px',
          }}
        >
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#fff',
              }}
            >
              <Truck size={16} style={{ color: 'var(--c-green, #34d399)' }} />
              Phí giao hàng mặc định (DEFAULT_SHIPPING_FEE)
            </label>
            <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
              Phí ship áp dụng khi phường/xã chưa được cấu hình giá riêng
            </div>
          </div>
          <div>
            <input
              type="number"
              step="1000"
              min="0"
              value={formSettings.DEFAULT_SHIPPING_FEE ?? ''}
              onChange={(e) => onSettingChange('DEFAULT_SHIPPING_FEE', e.target.value)}
              style={INPUT_STYLE}
            />
            <div style={{ fontSize: '12px', color: '#34d399', textAlign: 'right', marginTop: '4px' }}>
              {formSettings.DEFAULT_SHIPPING_FEE
                ? formatSettingsCurrency(formSettings.DEFAULT_SHIPPING_FEE)
                : ''}
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 240px',
            gap: '16px',
            alignItems: 'center',
            borderTop: '1px solid var(--border, rgba(255, 255, 255, 0.06))',
            paddingTop: '16px',
          }}
        >
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#fff',
              }}
            >
              <Clock size={16} style={{ color: '#a78bfa' }} />
              Thời gian giao hàng dự kiến (phút)
            </label>
            <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
              Thời gian trung bình hiển thị cho khách từ lúc đặt đến khi nhận món
            </div>
          </div>
          <input
            type="number"
            min="10"
            max="120"
            value={formSettings.ESTIMATED_DELIVERY_MINUTES ?? ''}
            onChange={(e) => onSettingChange('ESTIMATED_DELIVERY_MINUTES', e.target.value)}
            style={INPUT_STYLE}
          />
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 240px',
            gap: '16px',
            alignItems: 'center',
            borderTop: '1px solid var(--border, rgba(255, 255, 255, 0.06))',
            paddingTop: '16px',
          }}
        >
          <div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '14px',
                fontWeight: 600,
                color: '#fff',
              }}
            >
              <PhoneCall size={16} style={{ color: '#f43f5e' }} />
              Hotline hỗ trợ khách hàng
            </label>
            <div style={{ fontSize: '12px', color: 'var(--muted, #94a3b8)', marginTop: '2px' }}>
              Số tổng đài hiển thị trên hóa đơn và chân trang
            </div>
          </div>
          <input
            type="text"
            value={formSettings.STORE_HOTLINE ?? ''}
            onChange={(e) => onSettingChange('STORE_HOTLINE', e.target.value)}
            style={INPUT_STYLE}
          />
        </div>
      </form>
    </div>
  );
};
