import React from 'react';
import { DollarSign, Loader2, MapPin, Power, Search } from 'lucide-react';
import { EditShippingFeeModal } from './EditShippingFeeModal';
import { formatSettingsCurrency } from '../hooks/useAdminSettings';
import type { ServiceWard } from '../types';

interface ServiceWardsTabProps {
  districts: string[];
  isDistrictsError: boolean;
  onRetryDistricts: () => void;
  wards: ServiceWard[];
  totalWards: number;
  totalWardPages: number;
  isLoadingWards: boolean;
  isWardsError: boolean;
  onRetryWards: () => void;
  wardKeyword: string;
  onWardKeywordChange: (keyword: string) => void;
  districtFilter: string;
  onDistrictFilterChange: (district: string) => void;
  activeFilter: 'ALL' | 'ACTIVE' | 'INACTIVE';
  onActiveFilterChange: (filter: 'ALL' | 'ACTIVE' | 'INACTIVE') => void;
  wardPage: number;
  onWardPageChange: (page: number) => void;
  editingWard: ServiceWard | null;
  onEditWard: (ward: ServiceWard | null) => void;
  isUpdatingFee: boolean;
  onSaveFee: (id: number, fee: number) => Promise<ServiceWard>;
  onToggleWardActive: (id: number) => void;
}

export const ServiceWardsTab: React.FC<ServiceWardsTabProps> = ({
  districts,
  isDistrictsError,
  onRetryDistricts,
  wards,
  totalWards,
  totalWardPages,
  isLoadingWards,
  isWardsError,
  onRetryWards,
  wardKeyword,
  onWardKeywordChange,
  districtFilter,
  onDistrictFilterChange,
  activeFilter,
  onActiveFilterChange,
  wardPage,
  onWardPageChange,
  editingWard,
  onEditWard,
  isUpdatingFee,
  onSaveFee,
  onToggleWardActive,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {isDistrictsError && (
        <div className="card card-p" role="alert">
          Không thể tải danh sách quận/huyện.{' '}
          <button className="tlink" onClick={onRetryDistricts}>
            Thử lại
          </button>
        </div>
      )}

      <div className="card card-p" style={{ padding: '16px 20px', backgroundColor: 'var(--surface-1, #1e2238)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--muted, #94a3b8)',
              }}
            />
            <input
              type="text"
              placeholder="Tìm theo tên phường/xã..."
              value={wardKeyword}
              onChange={(e) => onWardKeywordChange(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 38px',
                borderRadius: '8px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
                color: '#fff',
                fontSize: '14px',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: 'var(--muted, #94a3b8)' }}>Quận/Huyện:</span>
            <select
              value={districtFilter}
              onChange={(e) => onDistrictFilterChange(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: '#1e2238',
                border: '1px solid var(--border, rgba(255, 255, 255, 0.15))',
                color: '#fff',
                fontSize: '13px',
              }}
            >
              <option value="ALL" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
                Tất cả quận/huyện
              </option>
              {districts.map((d) => (
                <option key={d} value={d} style={{ backgroundColor: '#1e2238', color: '#fff' }}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', color: 'var(--muted, #94a3b8)' }}>Trạng thái:</span>
            <select
              value={activeFilter}
              onChange={(e) => onActiveFilterChange(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                backgroundColor: '#1e2238',
                border: '1px solid var(--border, rgba(255, 255, 255, 0.15))',
                color: '#fff',
                fontSize: '13px',
              }}
            >
              <option value="ALL" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
                Tất cả
              </option>
              <option value="ACTIVE" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
                Đang phục vụ
              </option>
              <option value="INACTIVE" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
                Tạm dừng phục vụ
              </option>
            </select>
          </div>
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {isLoadingWards ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--muted, #94a3b8)' }}>
            <Loader2 className="spin" size={32} style={{ margin: '0 auto 12px' }} />
            <div>Đang tải danh sách khu vực giao hàng...</div>
          </div>
        ) : isWardsError ? (
          <div className="card card-p" role="alert" style={{ textAlign: 'center', padding: '40px' }}>
            Không thể tải danh sách phường/xã.{' '}
            <button className="tlink" onClick={onRetryWards}>
              Thử lại
            </button>
          </div>
        ) : wards.length === 0 ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'var(--muted, #94a3b8)' }}>
            <MapPin size={40} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
            <div style={{ fontSize: '15px', fontWeight: 500 }}>Không tìm thấy phường/xã nào</div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead>
                <tr
                  style={{
                    borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.1))',
                    color: 'var(--muted, #94a3b8)',
                    background: 'rgba(255, 255, 255, 0.02)',
                  }}
                >
                  <th style={{ padding: '14px 20px' }}>Phường / Xã</th>
                  <th style={{ padding: '14px 16px' }}>Quận / Huyện</th>
                  <th style={{ padding: '14px 16px' }}>Phí giao hàng</th>
                  <th style={{ padding: '14px 16px' }}>Trạng thái phục vụ</th>
                  <th style={{ padding: '14px 20px', textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {wards.map((ward) => (
                  <tr
                    key={ward.id}
                    style={{
                      borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.06))',
                      transition: 'background 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.03)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <td style={{ padding: '14px 20px', fontWeight: 600, color: '#fff' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <MapPin size={16} style={{ color: 'var(--c-blue, #60a5fa)' }} />
                        <span>{ward.wardName}</span>
                      </div>
                    </td>

                    <td style={{ padding: '14px 16px', color: '#cbd5e1' }}>{ward.district}</td>

                    <td style={{ padding: '14px 16px', fontWeight: 600, color: '#34d399' }}>
                      {formatSettingsCurrency(ward.shippingFee)}
                    </td>

                    <td style={{ padding: '14px 16px' }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 500,
                          backgroundColor: ward.isActive
                            ? 'rgba(16, 185, 129, 0.12)'
                            : 'rgba(239, 68, 68, 0.12)',
                          color: ward.isActive ? '#34d399' : '#f87171',
                        }}
                      >
                        <Power size={12} />
                        {ward.isActive ? 'Đang phục vụ' : 'Tạm dừng'}
                      </span>
                    </td>

                    <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-dark btn-sm"
                          onClick={() => onEditWard(ward)}
                          title="Sửa mức phí"
                          style={{ padding: '6px 12px', fontSize: '12px' }}
                        >
                          <DollarSign size={14} />
                          <span>Sửa phí</span>
                        </button>

                        <button
                          type="button"
                          className={ward.isActive ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm'}
                          onClick={() => onToggleWardActive(ward.id)}
                          title={ward.isActive ? 'Tạm dừng phục vụ' : 'Mở phục vụ'}
                          style={{
                            padding: '6px 12px',
                            fontSize: '12px',
                            color: ward.isActive ? '#f87171' : '#fff',
                            borderColor: ward.isActive ? 'rgba(239, 68, 68, 0.3)' : undefined,
                          }}
                        >
                          {ward.isActive ? 'Tắt' : 'Bật'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalWardPages > 1 && (
          <div
            style={{
              padding: '16px 20px',
              borderTop: '1px solid var(--border, rgba(255, 255, 255, 0.08))',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '13px',
              color: 'var(--muted, #94a3b8)',
            }}
          >
            <div>
              Trang {wardPage + 1} / {totalWardPages} (Tổng {totalWards} phường/xã)
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                className="btn btn-dark btn-sm"
                disabled={wardPage === 0}
                onClick={() => onWardPageChange(Math.max(0, wardPage - 1))}
              >
                Trước
              </button>
              <button
                className="btn btn-dark btn-sm"
                disabled={wardPage >= totalWardPages - 1}
                onClick={() => onWardPageChange(wardPage + 1)}
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </div>

      <EditShippingFeeModal
        isOpen={!!editingWard}
        ward={editingWard}
        onClose={() => onEditWard(null)}
        onSave={onSaveFee}
        isSubmitting={isUpdatingFee}
      />
    </div>
  );
};
