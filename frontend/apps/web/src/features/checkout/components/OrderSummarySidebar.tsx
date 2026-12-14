import React from 'react';
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, Sparkles } from 'lucide-react';
import type { CartResponse } from '@/shared/api/cartApi';
import type { CheckoutPreviewResponse } from '@/shared/api/orderApi';

interface OrderSummarySidebarProps {
  cart: CartResponse | null;
  preview: CheckoutPreviewResponse | null;
  previewLoading: boolean;
  previewError: string | null;
  selectedAddressId: number | null;
  isSubmitting: boolean;
  onPlaceOrder: () => void;
}

export const OrderSummarySidebar: React.FC<OrderSummarySidebarProps> = ({
  cart,
  preview,
  previewLoading,
  previewError,
  selectedAddressId,
  isSubmitting,
  onPlaceOrder,
}) => {
  return (
    <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
      <div className="card p-5 md:p-6 bg-[var(--surface)] border border-[var(--line)] shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--line)] mb-4">
          <h3 className="font-bold text-lg text-[var(--ink)]">Đơn hàng của bạn</h3>
          <span className="text-xs text-[var(--ink-3)]">{cart?.items.length} món</span>
        </div>

        <div className="max-h-60 overflow-y-auto space-y-3 pr-1 scrollbar-none mb-4">
          {cart?.items.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-[var(--surface-2)] overflow-hidden shrink-0 border border-[var(--line)]">
                {item.imageUrl ? (
                  <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[var(--ink-3)]">
                    TF
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-[var(--ink)] truncate">{item.productName}</h4>
                <p className="text-[11px] text-[var(--ink-3)]">
                  {Number(item.price).toLocaleString('vi-VN')}đ × {item.quantity}
                </p>
              </div>
              <span className="text-xs font-bold text-[var(--ink)] shrink-0">
                {Number(item.subtotal).toLocaleString('vi-VN')}đ
              </span>
            </div>
          ))}
        </div>

        {preview && preview.amountNeededForFreeShip > 0 && (
          <div className="p-3 rounded-xl bg-[var(--volt-soft)] mb-4 text-xs text-[var(--c-amber)]">
            <div className="flex items-center gap-1.5 font-bold mb-1">
              <Sparkles size={14} /> Mua thêm {Number(preview.amountNeededForFreeShip).toLocaleString('vi-VN')}đ để nhận FREESHIP sàn!
            </div>
            <div className="w-full bg-amber-200/60 rounded-full h-1.5 mt-1">
              <div
                className="bg-[var(--volt)] h-1.5 rounded-full"
                style={{
                  width: `${Math.min(100, (Number(preview.subtotalAmount) / Number(preview.freeShippingThreshold)) * 100)}%`,
                }}
              />
            </div>
          </div>
        )}

        {preview && preview.isFreeShippingByThreshold && (
          <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 text-xs font-semibold flex items-center gap-2 mb-4">
            <CheckCircle2 size={16} /> Đơn hàng của bạn đủ điều kiện FREESHIP toàn sàn!
          </div>
        )}

        <div className="space-y-2.5 pt-3 border-t border-[var(--line)] text-sm">
          <div className="flex justify-between text-[var(--ink-2)]">
            <span>Tiền món ăn:</span>
            <span className="font-medium text-[var(--ink)]">
              {Number(preview?.subtotalAmount ?? cart?.subtotal ?? 0).toLocaleString('vi-VN')}đ
            </span>
          </div>

          {preview && Number(preview.discountAmount) > 0 && (
            <div className="flex justify-between text-emerald-600 font-medium">
              <span>Giảm giá món:</span>
              <span>-{Number(preview.discountAmount).toLocaleString('vi-VN')}đ</span>
            </div>
          )}

          <div className="flex justify-between text-[var(--ink-2)]">
            <span>Phí giao hàng:</span>
            <span>
              {preview
                ? Number(preview.originalShippingFee) > 0
                  ? `${Number(preview.originalShippingFee).toLocaleString('vi-VN')}đ`
                  : '0đ'
                : '--'}
            </span>
          </div>

          {preview && Number(preview.thresholdShippingDiscount) > 0 && (
            <div className="flex justify-between text-emerald-600 text-xs">
              <span>Miễn phí vận chuyển sàn:</span>
              <span>-{Number(preview.thresholdShippingDiscount).toLocaleString('vi-VN')}đ</span>
            </div>
          )}

          {preview && Number(preview.voucherShippingDiscount) > 0 && (
            <div className="flex justify-between text-emerald-600 text-xs">
              <span>Voucher giảm phí ship:</span>
              <span>-{Number(preview.voucherShippingDiscount).toLocaleString('vi-VN')}đ</span>
            </div>
          )}

          {preview && (
            <div className="flex justify-between text-[var(--ink-2)] text-xs">
              <span>Phí ship thực tế:</span>
              <span className="font-semibold text-[var(--ink)]">
                {Number(preview.finalShippingFee) === 0
                  ? 'Miễn phí'
                  : `${Number(preview.finalShippingFee).toLocaleString('vi-VN')}đ`}
              </span>
            </div>
          )}

          {previewError && (
            <div className="p-2 rounded bg-red-50 text-red-600 text-xs flex items-center gap-1.5 mt-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{previewError}</span>
            </div>
          )}

          <div className="flex justify-between items-baseline pt-3 border-t border-[var(--line)]">
            <span className="font-bold text-base text-[var(--ink)]">Tổng thanh toán:</span>
            <div className="text-right">
              <span className="text-2xl font-bold text-[var(--c-red)]">
                {Number(preview?.totalAmount ?? cart?.subtotal ?? 0).toLocaleString('vi-VN')}đ
              </span>
              <p className="text-[11px] text-[var(--ink-3)]">(Đã bao gồm thuế & phí ship)</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlaceOrder}
          disabled={isSubmitting || previewLoading || !selectedAddressId || !!previewError}
          className="btn btn-primary btn-block btn-lg mt-6 shadow-md"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin mr-2" size={20} />
              Đang xử lý đơn hàng...
            </>
          ) : previewLoading ? (
            <>
              <Loader2 className="animate-spin mr-2" size={20} />
              Đang tính toán chi phí...
            </>
          ) : (
            <>
              <ShieldCheck size={20} />
              <span>Xác nhận Đặt hàng</span>
            </>
          )}
        </button>

        <p className="text-[11px] text-[var(--ink-3)] text-center mt-3">
          Nhấn “Xác nhận Đặt hàng” đồng nghĩa với việc bạn đồng ý với Điều khoản dịch vụ của ThunderFood.
        </p>
      </div>
    </div>
  );
};
