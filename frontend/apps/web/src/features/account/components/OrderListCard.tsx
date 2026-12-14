import React from 'react';
import { Calendar, CheckCircle2, ChevronRight, Loader2, QrCode, Star } from 'lucide-react';
import type { OrderListResponse } from '@/shared/api/orderApi';
import { formatItemPrice } from '../hooks/useCustomerOrders';

interface OrderListCardProps {
  order: OrderListResponse;
  isReviewed: boolean;
  isPayingSepay: boolean;
  onReview: () => void;
  onPayWithSepay: () => void;
  onCancel: () => void;
  onOpenDetail: () => void;
}

const renderStatusBadge = (status: string) => {
  switch (status) {
    case 'PENDING':
      return <span className="pill s-PENDING">Chờ xác nhận</span>;
    case 'CONFIRMED':
      return <span className="pill s-CONFIRMED">Đã xác nhận</span>;
    case 'PREPARING':
      return <span className="pill s-PREPARING">Đang nấu món</span>;
    case 'SHIPPING':
      return <span className="pill s-DELIVERING">Đang giao hàng</span>;
    case 'DELIVERED':
      return <span className="pill s-COMPLETED">Giao thành công</span>;
    case 'CANCELLED':
      return <span className="pill s-CANCELLED">Đã hủy</span>;
    default:
      return <span className="pill">{status}</span>;
  }
};

export const OrderListCard: React.FC<OrderListCardProps> = ({
  order,
  isReviewed,
  isPayingSepay,
  onReview,
  onPayWithSepay,
  onCancel,
  onOpenDetail,
}) => {
  const isPending = order.status === 'PENDING';

  return (
    <div className="card p-5 bg-[var(--surface)] border border-[var(--line)] hover:shadow-md transition-shadow">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--line)]">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm text-[var(--ink)]">#{order.orderCode}</span>
          <span className="text-xs text-[var(--ink-3)]">•</span>
          <span className="text-xs text-[var(--ink-3)] flex items-center gap-1">
            <Calendar size={13} />
            {new Date(order.createdAt).toLocaleString('vi-VN')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {order.paymentMethod === 'SEPAY' && (
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                order.paymentStatus === 'PAID'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {order.paymentStatus === 'PAID' ? 'SePay: Đã thanh toán' : 'SePay: Chờ thanh toán'}
            </span>
          )}
          {renderStatusBadge(order.status)}
        </div>
      </div>

      <div className="py-3.5 space-y-2.5">
        {order.previewItems?.map((item, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-[var(--surface-2)] overflow-hidden shrink-0 border border-[var(--line)]">
              {item.imageUrl || item.thumbnailUrl ? (
                <img
                  src={item.imageUrl || item.thumbnailUrl || ''}
                  alt={item.productName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[var(--ink-3)]">
                  TF
                </div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-[var(--ink)] truncate">{item.productName}</h4>
              <p className="text-xs text-[var(--ink-3)]">
                Số lượng: {item.quantity} • Đơn giá: {formatItemPrice(item.productPrice ?? item.unitPrice)}đ
              </p>
            </div>
            <span className="text-sm font-semibold text-[var(--ink)] shrink-0">
              {formatItemPrice(item.lineTotal)}đ
            </span>
          </div>
        ))}

        {order.totalItems > (order.previewItems?.length || 0) && (
          <p className="text-xs text-[var(--ink-3)] italic">
            ...và thêm {order.totalItems - (order.previewItems?.length || 0)} món khác
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--line)]">
        <div>
          <span className="text-xs text-[var(--ink-3)]">Tổng thanh toán ({order.totalItems} món): </span>
          <span className="text-lg font-bold text-[var(--c-red)] ml-1">
            {Number(order.totalAmount).toLocaleString('vi-VN')}đ
          </span>
        </div>

        <div className="flex items-center gap-2">
          {order.status === 'DELIVERED' &&
            (isReviewed ? (
              <span className="pill p-COMPLETED flex items-center gap-1" aria-label="Đã đánh giá tất cả món trong đơn">
                <CheckCircle2 size={14} /> Đã đánh giá
              </span>
            ) : (
              <button type="button" onClick={onReview} className="btn btn-sm btn-soft text-xs px-3">
                <Star size={15} /> Đánh giá
              </button>
            ))}

          {isPending && order.paymentMethod === 'SEPAY' && order.paymentStatus !== 'PAID' && (
            <button
              type="button"
              disabled={isPayingSepay}
              onClick={onPayWithSepay}
              className="btn btn-sm btn-soft text-xs px-3 text-[var(--c-blue)]"
            >
              {isPayingSepay ? <Loader2 size={15} className="animate-spin" /> : <QrCode size={15} />}
              <span>Thanh toán SePay</span>
            </button>
          )}

          {isPending && order.paymentStatus !== 'PAID' && (
            <button
              type="button"
              onClick={onCancel}
              className="btn btn-sm btn-ghost text-[var(--c-red)] hover:bg-red-50 text-xs px-3"
            >
              Hủy đơn
            </button>
          )}

          <button type="button" onClick={onOpenDetail} className="btn btn-sm btn-primary text-xs px-4">
            <span>Xem chi tiết & Theo dõi</span>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
