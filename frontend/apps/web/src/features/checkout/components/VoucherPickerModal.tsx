import React from 'react';
import { Loader2, Ticket, X } from 'lucide-react';
import type { VoucherClientResponse } from '@/shared/api/voucherApi';

interface VoucherPickerModalProps {
  voucherModalType: 'PRODUCT' | 'SHIPPING' | null;
  loadingVouchers: boolean;
  vouchers: VoucherClientResponse[];
  selectedCode: string;
  onSelectCode: (nextCode: string) => void;
  onClose: () => void;
}

export const VoucherPickerModal: React.FC<VoucherPickerModalProps> = ({
  voucherModalType,
  loadingVouchers,
  vouchers,
  selectedCode,
  onSelectCode,
  onClose,
}) => {
  if (!voucherModalType) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card w-full max-w-lg bg-[var(--surface)] border border-[var(--line)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-4 border-b border-[var(--line)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[var(--volt-soft)] text-[var(--c-amber)]">
              <Ticket size={20} />
            </span>
            <h3 className="font-bold text-base text-[var(--ink)]">
              {voucherModalType === 'PRODUCT' ? 'Chọn Voucher Món Ăn' : 'Chọn Voucher Vận Chuyển'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--surface-2)] text-[var(--ink-3)]"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {loadingVouchers ? (
            <div className="py-12 text-center text-sm text-[var(--ink-3)]">
              <Loader2 className="animate-spin inline mr-2 text-[var(--volt)]" size={20} /> Đang kiểm tra mã...
            </div>
          ) : vouchers.length === 0 ? (
            <div className="py-12 text-center text-sm text-[var(--ink-3)]">
              Không có mã giảm giá nào thuộc loại này.
            </div>
          ) : (
            vouchers.map((v) => {
              const isPercent = v.discountType === 'PERCENT' || v.discountType === 'PERCENTAGE';
              const isEligible = v.eligible;
              const isSelected = selectedCode === v.code;

              return (
                <div
                  key={v.id}
                  className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 transition-all ${
                    isSelected
                      ? 'border-[var(--ink)] bg-amber-50/20'
                      : isEligible
                        ? 'border-[var(--line)] hover:border-[var(--ink-3)] bg-[var(--surface)]'
                        : 'border-[var(--line)] bg-[var(--surface-2)]/40 opacity-60'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono font-bold text-sm text-[var(--ink)]">{v.code}</span>
                      <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-[var(--volt-soft)] text-[var(--c-amber)]">
                        {isPercent
                          ? `Giảm ${v.discountValue}%`
                          : `Giảm ${Number(v.discountValue).toLocaleString('vi-VN')}đ`}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--ink-2)] line-clamp-1">{v.description || v.name}</p>
                    <div className="text-[11px] text-[var(--ink-3)] mt-1">
                      Đơn tối thiểu {Number(v.minOrderAmount).toLocaleString('vi-VN')}đ • HSD:{' '}
                      {new Date(v.endDate).toLocaleDateString('vi-VN')}
                    </div>
                    {!isEligible && v.ineligibleReason && (
                      <div className="text-[11px] text-red-500 font-medium mt-1">{v.ineligibleReason}</div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!isEligible}
                    onClick={() => {
                      onSelectCode(isSelected ? '' : v.code);
                      onClose();
                    }}
                    className={`btn btn-sm shrink-0 ${
                      isSelected
                        ? 'btn-ghost text-xs'
                        : isEligible
                          ? 'btn-primary text-xs'
                          : 'btn-soft text-xs is-disabled'
                    }`}
                  >
                    {isSelected ? 'Gỡ bỏ' : 'Áp dụng'}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 border-t border-[var(--line)] bg-[var(--surface-2)] flex justify-end">
          <button type="button" onClick={onClose} className="btn btn-sm btn-ghost">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
