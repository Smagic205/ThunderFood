import React from 'react';
import { Loader2, MapPin, Phone, Truck, User, X } from 'lucide-react';
import type { OrderResponse, OrderTrackingResponse } from '@/shared/api/orderApi';
import { formatItemPrice } from '../hooks/useCustomerOrders';

interface OrderDetailModalProps {
  isOpen: boolean;
  loadingDetail: boolean;
  detailData: OrderResponse | null;
  trackingData: OrderTrackingResponse | null;
  onClose: () => void;
  onRequestCancel: (orderId: number) => void;
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  isOpen,
  loadingDetail,
  detailData,
  trackingData,
  onClose,
  onRequestCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="card w-full max-w-2xl bg-[var(--surface)] border border-[var(--line)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 md:p-5 border-b border-[var(--line)] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg text-[var(--ink)]">
              Chi tiết đơn hàng {detailData?.orderCode ? `#${detailData.orderCode}` : ''}
            </h3>
            {detailData && (
              <p className="text-xs text-[var(--ink-3)]">
                Đặt lúc: {new Date(detailData.createdAt).toLocaleString('vi-VN')}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--surface-2)] text-[var(--ink-3)]"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-4 md:p-6 overflow-y-auto space-y-6 flex-1">
          {loadingDetail ? (
            <div className="py-16 text-center">
              <Loader2 className="animate-spin text-[var(--volt)] mx-auto mb-3" size={32} />
              <p className="text-sm text-[var(--ink-2)]">Đang tải chi tiết đơn hàng...</p>
            </div>
          ) : detailData ? (
            <>
              <div className="p-4 rounded-xl bg-[var(--surface-2)]/40 border border-[var(--line)]">
                <h4 className="font-bold text-sm text-[var(--ink)] mb-3 flex items-center gap-1.5">
                  <Truck size={17} className="text-[var(--c-amber)]" /> Trạng thái giao hàng
                </h4>

                {trackingData?.shipperName && (
                  <div className="mb-4 p-3 rounded-lg bg-[var(--surface)] border border-[var(--line)] flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-[var(--volt-soft)] text-[var(--c-amber)] flex items-center justify-center font-bold text-sm">
                        <User size={18} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[var(--ink)]">
                          Tài xế giao hàng: {trackingData.shipperName}
                        </p>
                        <p className="text-[11px] text-[var(--ink-3)]">
                          Số điện thoại: {trackingData.shipperPhone}
                        </p>
                      </div>
                    </div>
                    {trackingData.shipperPhone && (
                      <a
                        href={`tel:${trackingData.shipperPhone}`}
                        className="btn btn-sm btn-primary text-xs gap-1 py-1 px-3"
                      >
                        <Phone size={13} /> Gọi ngay
                      </a>
                    )}
                  </div>
                )}

                <div className="space-y-3 relative pl-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-[var(--line)]">
                  {(trackingData?.timeline || []).map((step, idx) => (
                    <div key={idx} className="relative">
                      <div className="absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 border-[var(--surface)] bg-[var(--volt)]" />
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-bold text-xs text-[var(--ink)]">
                          {step.status === 'PENDING' && 'Khách hàng đặt hàng'}
                          {step.status === 'CONFIRMED' && 'Cửa hàng đã xác nhận'}
                          {step.status === 'PREPARING' && 'Bếp đang chuẩn bị món'}
                          {step.status === 'SHIPPING' && 'Shipper đang giao hàng'}
                          {step.status === 'DELIVERED' && 'Giao hàng thành công'}
                          {step.status === 'CANCELLED' && 'Đơn hàng đã hủy'}
                        </span>
                        <span className="text-[11px] text-[var(--ink-3)] shrink-0">
                          {new Date(step.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      {step.note && <p className="text-xs text-[var(--ink-2)] mt-0.5">{step.note}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface)]">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--ink-3)] mb-2">
                  Thông tin giao nhận
                </h4>
                <div className="space-y-1 text-sm">
                  <p className="font-bold text-[var(--ink)]">
                    {detailData.receiverName}{' '}
                    <span className="font-normal text-[var(--ink-2)]">({detailData.receiverPhone})</span>
                  </p>
                  <p className="text-xs text-[var(--ink-2)] flex items-start gap-1">
                    <MapPin size={14} className="shrink-0 text-[var(--ink-3)] mt-0.5" />
                    <span>{detailData.shippingAddress}</span>
                  </p>
                  {detailData.note && (
                    <p className="text-xs text-[var(--c-amber)] font-medium mt-1">Ghi chú: {detailData.note}</p>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-bold text-xs uppercase tracking-wider text-[var(--ink-3)] mb-2">
                  Món ăn đã đặt ({detailData.items.length})
                </h4>
                <div className="border border-[var(--line)] rounded-xl divide-y divide-[var(--line)] overflow-hidden">
                  {detailData.items.map((item, idx) => (
                    <div key={idx} className="p-3 flex items-center gap-3">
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
                        <h5 className="font-bold text-sm text-[var(--ink)] truncate">{item.productName}</h5>
                        <span className="text-xs text-[var(--ink-3)]">
                          {formatItemPrice(item.productPrice ?? item.unitPrice)}đ × {item.quantity}
                        </span>
                      </div>
                      <span className="font-bold text-sm text-[var(--ink)]">
                        {formatItemPrice(item.lineTotal)}đ
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] space-y-2 text-sm">
                <div className="flex justify-between text-[var(--ink-2)]">
                  <span>Tiền món ăn:</span>
                  <span className="font-medium text-[var(--ink)]">
                    {Number(detailData.subtotalAmount).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                {Number(detailData.discountAmount) > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Giảm giá món ({detailData.productVoucher?.code || 'Voucher'}):</span>
                    <span>-{Number(detailData.discountAmount).toLocaleString('vi-VN')}đ</span>
                  </div>
                )}

                <div className="flex justify-between text-[var(--ink-2)]">
                  <span>Phí giao hàng:</span>
                  <span className="text-[var(--ink)]">
                    {Number(detailData.originalShippingFee).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                {Number(detailData.originalShippingFee) > Number(detailData.shippingFee) && (
                  <div className="flex justify-between text-emerald-600 text-xs">
                    <span>Giảm phí giao hàng:</span>
                    <span>
                      -{Number(Number(detailData.originalShippingFee) - Number(detailData.shippingFee)).toLocaleString('vi-VN')}đ
                    </span>
                  </div>
                )}

                <div className="flex justify-between items-baseline pt-2 border-t border-[var(--line)]">
                  <span className="font-bold text-base text-[var(--ink)]">Tổng tiền:</span>
                  <span className="text-xl font-bold text-[var(--c-red)]">
                    {Number(detailData.totalAmount).toLocaleString('vi-VN')}đ
                  </span>
                </div>

                <div className="text-xs text-[var(--ink-3)] pt-1 flex items-center justify-between">
                  <span>
                    Phương thức thanh toán: <b>{detailData.paymentMethod}</b>
                  </span>
                  <span>
                    Trạng thái: <b>{detailData.paymentStatus}</b>
                  </span>
                </div>
              </div>
            </>
          ) : null}
        </div>

        <div className="p-4 border-t border-[var(--line)] bg-[var(--surface-2)] flex items-center justify-between">
          {detailData?.status === 'PENDING' ? (
            <button
              type="button"
              onClick={() => onRequestCancel(detailData.id)}
              className="btn btn-sm btn-ghost text-[var(--c-red)] hover:bg-red-50 text-xs"
            >
              Hủy đơn này
            </button>
          ) : (
            <div />
          )}

          <button type="button" onClick={onClose} className="btn btn-sm btn-primary text-xs px-5">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
