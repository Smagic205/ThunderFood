import React from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MapPin, Plus } from 'lucide-react';
import type { CustomerAddress } from '@/shared/api/addressApi';

interface DeliveryAddressCardProps {
  addresses: CustomerAddress[];
  selectedAddressId: number | null;
  loadingAddresses: boolean;
  onSelectAddress: (id: number) => void;
}

export const DeliveryAddressCard: React.FC<DeliveryAddressCardProps> = ({
  addresses,
  selectedAddressId,
  loadingAddresses,
  onSelectAddress,
}) => {
  return (
    <div className="card p-5 md:p-6 bg-[var(--surface)] border border-[var(--line)]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-[var(--volt-soft)] text-[var(--c-amber)]">
            <MapPin size={20} />
          </span>
          <h3 className="font-bold text-lg text-[var(--ink)]">Địa chỉ giao hàng</h3>
        </div>
        <Link to="/account/addresses" className="text-xs font-semibold text-[var(--c-blue)] hover:underline flex items-center gap-1">
          <Plus size={14} /> Quản lý địa chỉ
        </Link>
      </div>

      {loadingAddresses ? (
        <div className="py-6 text-center text-sm text-[var(--ink-3)]">
          <Loader2 className="animate-spin inline mr-2 text-[var(--volt)]" size={18} /> Đang tải địa chỉ...
        </div>
      ) : addresses.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-[var(--line)] text-center">
          <p className="text-sm text-[var(--ink-2)] mb-3">Bạn chưa lưu địa chỉ nhận hàng nào.</p>
          <Link to="/account/addresses" className="btn btn-sm btn-primary">
            <Plus size={16} /> Thêm địa chỉ mới
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {addresses.map((addr) => {
            const isSelected = addr.id === selectedAddressId;
            const isInactiveWard = addr.ward && addr.ward.isActive === false;

            return (
              <div
                key={addr.id}
                onClick={() => !isInactiveWard && onSelectAddress(addr.id)}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                  isSelected
                    ? 'border-[var(--ink)] bg-amber-50/20 dark:bg-amber-950/10 shadow-sm'
                    : 'border-[var(--line)] hover:border-[var(--ink-3)] bg-[var(--surface)]'
                } ${isInactiveWard ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <input
                  type="radio"
                  name="delivery_address"
                  checked={isSelected}
                  onChange={() => onSelectAddress(addr.id)}
                  disabled={isInactiveWard}
                  className="mt-1 accent-[var(--ink)]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-bold text-sm text-[var(--ink)]">{addr.receiverName}</span>
                    <span className="text-xs text-[var(--ink-2)]">({addr.phone})</span>
                    {addr.isDefault && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--volt-soft)] text-[var(--c-amber)]">
                        Mặc định
                      </span>
                    )}
                    {isInactiveWard && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-600">
                        Khu vực tạm ngưng phục vụ
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--ink-2)] line-clamp-2">{addr.fullAddress}</p>
                  {addr.ward && (
                    <div className="text-[11px] text-[var(--ink-3)] mt-1">
                      Phí ship khu vực: <b>{Number(addr.ward.shippingFee).toLocaleString('vi-VN')}đ</b>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
