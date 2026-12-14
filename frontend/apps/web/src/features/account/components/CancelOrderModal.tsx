import React from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';

interface CancelOrderModalProps {
  isOpen: boolean;
  cancelReason: string;
  isCancelling: boolean;
  onReasonChange: (reason: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}

export const CancelOrderModal: React.FC<CancelOrderModalProps> = ({
  isOpen,
  cancelReason,
  isCancelling,
  onReasonChange,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card w-full max-w-md bg-[var(--surface)] border border-[var(--line)] shadow-2xl p-6">
        <div className="w-12 h-12 rounded-full bg-red-100 text-[var(--c-red)] flex items-center justify-center mx-auto mb-3">
          <AlertCircle size={24} />
        </div>
        <h3 className="text-lg font-bold text-[var(--ink)] text-center mb-1">Xác nhận hủy đơn hàng</h3>
        <p className="text-xs text-[var(--ink-2)] text-center mb-4">
          Món ăn sẽ được hoàn tồn kho và các voucher áp dụng sẽ được trả lại tài khoản của bạn.
        </p>

        <div className="mb-4">
          <label className="lbl text-xs mb-1">Lý do hủy đơn *</label>
          <textarea
            value={cancelReason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder="Ví dụ: Đổi ý không muốn ăn, đặt nhầm địa chỉ, bận việc đột xuất..."
            className="textarea w-full text-xs h-20"
            maxLength={200}
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-ghost flex-1 text-xs"
            disabled={isCancelling}
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isCancelling || !cancelReason.trim()}
            className="btn btn-danger flex-1 text-xs"
          >
            {isCancelling ? <Loader2 className="animate-spin mr-1" size={15} /> : null}
            <span>Xác nhận hủy</span>
          </button>
        </div>
      </div>
    </div>
  );
};
