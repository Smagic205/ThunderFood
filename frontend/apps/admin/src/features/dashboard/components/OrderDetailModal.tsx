import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X, Info, User, Phone, MapPin, CreditCard, CheckCircle2, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import type { RecentOrderItem, OrderStatus } from '../types';
import { ordersApi } from '@/features/orders/api/ordersApi';
import type { PaymentMethod, PaymentStatus } from '@/features/orders/types';

interface OrderDetailModalProps {
  order: RecentOrderItem | null;
  onClose: () => void;
}

const getPaymentMethodLabel = (method?: PaymentMethod | string | null) => {
  switch (method) {
    case 'COD':
      return 'Tiền mặt khi nhận hàng (COD)';
    case 'VNPAY':
      return 'Ví điện tử VNPAY';
    case 'MOMO':
      return 'Ví MoMo';
    case 'STRIPE':
      return 'Thẻ thanh toán quốc tế (Stripe)';
    case 'SEPAY':
      return 'Chuyển khoản ngân hàng (SePay)';
    default:
      return method || 'Chưa xác định';
  }
};

const getPaymentStatusBadge = (status?: PaymentStatus | string | null) => {
  switch (status) {
    case 'PAID':
      return <span className="pill p-green">Đã thanh toán</span>;
    case 'REFUNDED':
      return <span className="pill p-red">Đã hoàn tiền</span>;
    case 'UNPAID':
      return <span className="pill p-amber">Chưa thanh toán</span>;
    default:
      return null;
  }
};

const getHistoryLabel = (status: OrderStatus) => {
  switch (status) {
    case 'PENDING':
      return 'Đơn hàng được khởi tạo';
    case 'CONFIRMED':
      return 'Nhân viên điều phối đã xác nhận đơn';
    case 'DELIVERING':
      return 'Đơn hàng đang được giao';
    case 'DELIVERED':
      return 'Giao hàng thành công';
    case 'CANCELLED':
      return 'Đơn hàng đã bị hủy';
    default:
      return status;
  }
};

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({ order, onClose }) => {
  const {
    data: detail,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-order-detail', order?.orderCode],
    queryFn: () => ordersApi.getOrderByCode(order!.orderCode),
    enabled: Boolean(order?.orderCode),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'PENDING':
        return <span className="pill p-amber">Chờ xác nhận</span>;
      case 'CONFIRMED':
        return <span className="pill p-blue">Đã xác nhận</span>;
      case 'DELIVERING':
        return <span className="pill p-teal">Đang giao</span>;
      case 'DELIVERED':
        return <span className="pill p-green">Đã giao</span>;
      case 'CANCELLED':
        return <span className="pill p-red">Đã hủy</span>;
      default:
        return <span className="pill">{status}</span>;
    }
  };

  const formatVnd = (amount: number) => `${amount.toLocaleString('vi-VN')} ₫`;

  const displayStatus = detail?.status ?? order.status;
  const displayCreatedAt = detail?.createdAt ?? order.createdAt;
  const displayReceiverName = detail?.receiverName || detail?.customer || order.customerName;
  const displayReceiverPhone = detail?.receiverPhone || order.receiverPhone;
  const displayItemCount = detail?.itemCount ?? order.itemCount;
  const displayTotalAmount = detail?.totalAmount ?? order.totalAmount;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        backdropFilter: 'blur(6px)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        animation: 'fade 0.2s ease',
      }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-order-modal-title"
        className="card card-p"
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '90vh',
          overflowY: 'auto',
          backgroundColor: 'var(--surface-1)',
          border: '1px solid var(--border)',
          borderRadius: '16px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 id="dashboard-order-modal-title" style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>
                Đơn hàng #{order.orderCode}
              </h2>
              {getStatusBadge(displayStatus)}
              {detail?.paymentStatus && getPaymentStatusBadge(detail.paymentStatus)}
            </div>
            <div className="muted" style={{ fontSize: '12.5px', marginTop: '4px' }}>
              Đặt lúc: {displayCreatedAt}
            </div>
          </div>
          <button
            type="button"
            className="ibtn"
            onClick={onClose}
            aria-label="Đóng"
            style={{ width: '36px', height: '36px' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Read-only Alert */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            border: '1px solid rgba(59, 130, 246, 0.25)',
            color: '#60a5fa',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          <Info size={16} style={{ flexShrink: 0 }} />
          <span>
            <b>Quyền Admin:</b> Chế độ chỉ xem (Read-only). Việc xác nhận, gom gói và giao hàng do nhân viên điều phối (Staff) xử lý.
          </span>
        </div>

        {isLoading ? (
          <div style={{ padding: '32px 16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px' }}>
            <Loader2 size={20} className="spin" />
            <span className="muted" style={{ fontSize: '13.5px' }}>Đang tải chi tiết đơn hàng từ máy chủ...</span>
          </div>
        ) : isError ? (
          <div
            role="alert"
            style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <span style={{ color: '#f87171', fontSize: '13.5px' }}>
              {error instanceof Error ? error.message : 'Không thể tải chi tiết đơn hàng'}
            </span>
            <button type="button" className="btn btn-dark btn-sm" onClick={() => refetch()}>
              <RefreshCw size={14} />
              Thử lại
            </button>
          </div>
        ) : (
          <>
            {/* Thông tin khách hàng */}
            <div
              style={{
                backgroundColor: 'var(--surface-2)',
                borderRadius: '12px',
                padding: '14px',
                marginBottom: '16px',
              }}
            >
              <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px', color: 'var(--ink)' }}>
                Thông tin giao hàng
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <User size={15} className="muted" />
                  <span>Người nhận: <b>{displayReceiverName}</b></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Phone size={15} className="muted" />
                  <span>Số điện thoại: <b>{displayReceiverPhone}</b></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <MapPin size={15} className="muted" />
                  <span>Địa chỉ: {detail?.shippingAddress || 'Chưa có thông tin địa chỉ'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CreditCard size={15} className="muted" />
                  <span>Thanh toán: {getPaymentMethodLabel(detail?.paymentMethod)}</span>
                </div>
              </div>
            </div>

            {/* Chi tiết món & tổng tiền */}
            <div
              style={{
                backgroundColor: 'var(--surface-2)',
                borderRadius: '12px',
                padding: '14px',
                marginBottom: '20px',
              }}
            >
              <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px', color: 'var(--ink)' }}>
                Chi tiết đơn hàng ({displayItemCount} món)
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '12px' }}>
                {detail?.items && detail.items.length > 0 ? (
                  detail.items.map((item, idx) => (
                    <div key={`${item.productId}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13.5px', gap: '12px' }}>
                      <span>{item.productName} × {item.quantity}</span>
                      <b>{formatVnd(item.lineTotal)}</b>
                    </div>
                  ))
                ) : (
                  <div className="muted" style={{ fontSize: '13px' }}>Không có chi tiết món ăn</div>
                )}
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }} className="muted">
                  <span>Tạm tính</span>
                  <span>{formatVnd(detail?.subtotalAmount ?? displayTotalAmount)}</span>
                </div>
                {(detail?.discountAmount ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--c-green, #10b981)' }}>
                    <span>Giảm giá món {detail?.voucherProduct ? `(${detail.voucherProduct})` : ''}</span>
                    <span>-{formatVnd(detail!.discountAmount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }} className="muted">
                  <span>Phí vận chuyển</span>
                  <span>{(detail?.shippingFee ?? 0) > 0 ? formatVnd(detail!.shippingFee) : 'Miễn phí'}</span>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '15px',
                    fontWeight: 700,
                    color: 'var(--ink)',
                    marginTop: '4px',
                  }}
                >
                  <span>Tổng thanh toán</span>
                  <span style={{ color: 'var(--brand-primary, #ff5722)' }}>{formatVnd(displayTotalAmount)}</span>
                </div>
              </div>
            </div>

            {/* Lịch sử trạng thái */}
            {detail?.history && detail.history.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <h4 style={{ fontSize: '14px', fontWeight: 600, marginBottom: '10px', color: 'var(--ink)' }}>
                  Tiến trình đơn
                </h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', position: 'relative', paddingLeft: '8px' }}>
                  {detail.history.map((step, idx) => {
                    const isCancelled = step.status === 'CANCELLED';
                    return (
                      <div key={`${step.status}-${idx}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '13px' }}>
                        {isCancelled ? (
                          <AlertCircle size={16} color="var(--c-red)" style={{ marginTop: '2px', flexShrink: 0 }} />
                        ) : (
                          <CheckCircle2 size={16} color={step.status === 'PENDING' ? 'var(--c-green)' : 'var(--c-blue)'} style={{ marginTop: '2px', flexShrink: 0 }} />
                        )}
                        <div>
                          <b>{getHistoryLabel(step.status)}</b>
                          <div className="muted" style={{ fontSize: '12px' }}>
                            {step.createdAt}{step.note ? ` · ${step.note}` : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* Nút hành động */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="btn btn-ghost" onClick={onClose} style={{ minWidth: '90px' }}>
            Đóng
          </button>
          <Link
            to={`/admin/orders?open=${encodeURIComponent(order.orderCode)}`}
            onClick={onClose}
            className="btn btn-primary"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            Mở trang đơn hàng
          </Link>
        </div>
      </div>
    </div>
  );
};
