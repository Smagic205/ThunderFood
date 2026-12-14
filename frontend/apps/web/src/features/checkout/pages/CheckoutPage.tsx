import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CreditCard, Loader2, Percent, ShoppingBag, Ticket, Truck, X } from 'lucide-react';
import { useCheckout } from '../hooks/useCheckout';
import { DeliveryAddressCard } from '../components/DeliveryAddressCard';
import { OrderSummarySidebar } from '../components/OrderSummarySidebar';
import { VoucherPickerModal } from '../components/VoucherPickerModal';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    addresses,
    selectedAddressId,
    setSelectedAddressId,
    loadingAddresses,
    availableVouchers,
    loadingVouchers,
    productVoucherCode,
    setProductVoucherCode,
    shippingVoucherCode,
    setShippingVoucherCode,
    voucherModalType,
    setVoucherModalType,
    paymentMethod,
    setPaymentMethod,
    note,
    setNote,
    preview,
    previewLoading,
    previewError,
    isSubmitting,
    handlePlaceOrder,
  } = useCheckout();

  const productVouchers = availableVouchers.filter((v) => v.voucherType === 'PRODUCT');
  const shippingVouchers = availableVouchers.filter((v) => v.voucherType === 'SHIPPING');

  if (!cart && loadingAddresses) {
    return (
      <div className="container py-32 text-center">
        <Loader2 className="animate-spin text-[var(--volt)] mx-auto mb-3" size={38} />
        <p className="text-[var(--ink-2)] font-medium">Đang chuẩn bị thông tin thanh toán...</p>
      </div>
    );
  }

  if (cart && cart.items.length === 0) {
    return (
      <div className="container py-20 text-center max-w-lg mx-auto">
        <div className="w-16 h-16 rounded-full bg-[var(--surface-2)] flex items-center justify-center mx-auto mb-4 text-[var(--ink-3)]">
          <ShoppingBag size={32} />
        </div>
        <h2 className="text-xl font-bold text-[var(--ink)] mb-2">Giỏ hàng của bạn đang trống</h2>
        <p className="text-sm text-[var(--ink-2)] mb-6">
          Hãy thêm món ăn yêu thích vào giỏ trước khi tiến hành thanh toán nhé.
        </p>
        <Link to="/menu" className="btn btn-primary">
          Khám phá thực đơn ngay
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="flex items-center gap-2 text-sm text-[var(--ink-3)] mb-4">
        <Link to="/cart" className="hover:text-[var(--ink)] flex items-center gap-1">
          <ArrowLeft size={16} /> Quay lại giỏ hàng
        </Link>
        <span>/</span>
        <span className="text-[var(--ink)] font-semibold">Xác nhận thanh toán</span>
      </div>

      <h1 className="text-2xl md:text-3xl font-bold text-[var(--ink)] mb-6">Thanh toán & Đặt hàng</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <DeliveryAddressCard
            addresses={addresses}
            selectedAddressId={selectedAddressId}
            loadingAddresses={loadingAddresses}
            onSelectAddress={setSelectedAddressId}
          />

          <div className="card p-5 md:p-6 bg-[var(--surface)] border border-[var(--line)]">
            <div className="flex items-center gap-2 mb-4">
              <span className="p-1.5 rounded-lg bg-[var(--volt-soft)] text-[var(--c-amber)]">
                <Ticket size={20} />
              </span>
              <h3 className="font-bold text-lg text-[var(--ink)]">Mã giảm giá & Ưu đãi</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <Percent size={15} className="text-[var(--c-amber)]" /> Voucher Món Ăn
                  </span>
                  <button
                    type="button"
                    onClick={() => setVoucherModalType('PRODUCT')}
                    className="text-xs font-semibold text-[var(--c-blue)] hover:underline"
                  >
                    Chọn voucher
                  </button>
                </div>

                {productVoucherCode ? (
                  <div className="flex items-center justify-between bg-[var(--surface)] px-3 py-2 rounded-lg border border-[var(--line)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-sm text-[var(--ink)]">{productVoucherCode}</span>
                      {preview?.productVoucher && (
                        <span className="text-xs text-emerald-600 font-semibold truncate">
                          -{Number(preview.discountAmount).toLocaleString('vi-VN')}đ
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductVoucherCode('')}
                      className="p-1 hover:bg-[var(--surface-2)] rounded text-[var(--ink-3)]"
                      title="Gỡ bỏ"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Nhập mã voucher món..."
                      className="input h-9 text-xs uppercase"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          setProductVoucherCode((e.target as HTMLInputElement).value.toUpperCase());
                        }
                      }}
                      onBlur={(e) => {
                        if (e.target.value.trim()) setProductVoucherCode(e.target.value.toUpperCase());
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="p-3.5 rounded-xl border border-[var(--line)] bg-[var(--surface-2)]/40">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
                    <Truck size={15} className="text-emerald-500" /> Voucher Vận Chuyển
                  </span>
                  <button
                    type="button"
                    onClick={() => setVoucherModalType('SHIPPING')}
                    className="text-xs font-semibold text-[var(--c-blue)] hover:underline"
                  >
                    Chọn voucher
                  </button>
                </div>

                {shippingVoucherCode ? (
                  <div className="flex items-center justify-between bg-[var(--surface)] px-3 py-2 rounded-lg border border-[var(--line)]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-sm text-[var(--ink)]">{shippingVoucherCode}</span>
                      {preview?.shippingVoucher && (
                        <span className="text-xs text-emerald-600 font-semibold truncate">
                          -{Number(preview.voucherShippingDiscount).toLocaleString('vi-VN')}đ ship
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShippingVoucherCode('')}
                      className="p-1 hover:bg-[var(--surface-2)] rounded text-[var(--ink-3)]"
                      title="Gỡ bỏ"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Nhập mã voucher ship..."
                      className="input h-9 text-xs uppercase"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          setShippingVoucherCode((e.target as HTMLInputElement).value.toUpperCase());
                        }
                      }}
                      onBlur={(e) => {
                        if (e.target.value.trim()) setShippingVoucherCode(e.target.value.toUpperCase());
                      }}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="card p-5 md:p-6 bg-[var(--surface)] border border-[var(--line)]">
            <div className="flex items-center gap-2 mb-4">
              <span className="p-1.5 rounded-lg bg-[var(--volt-soft)] text-[var(--c-amber)]">
                <CreditCard size={20} />
              </span>
              <h3 className="font-bold text-lg text-[var(--ink)]">Phương thức thanh toán</h3>
            </div>

            <div className="space-y-3">
              <label
                className={`opt p-3.5 flex items-center justify-between rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'COD' ? 'border-[var(--ink)] bg-amber-50/20 shadow-sm' : 'border-[var(--line)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    value="COD"
                    checked={paymentMethod === 'COD'}
                    onChange={() => setPaymentMethod('COD')}
                  />
                  <div>
                    <h4 className="text-sm font-bold text-[var(--ink)]">Thanh toán khi nhận hàng (COD)</h4>
                    <p className="text-xs text-[var(--ink-2)]">Thanh toán bằng tiền mặt khi shipper giao tận nơi</p>
                  </div>
                </div>
                <span className="pay-logo bg-emerald-600">COD</span>
              </label>

              <label
                className={`opt p-3.5 flex items-center justify-between rounded-xl border cursor-pointer transition-all ${
                  paymentMethod === 'SEPAY' ? 'border-[var(--ink)] bg-amber-50/20 shadow-sm' : 'border-[var(--line)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="payment"
                    value="SEPAY"
                    checked={paymentMethod === 'SEPAY'}
                    onChange={() => setPaymentMethod('SEPAY')}
                  />
                  <div>
                    <h4 className="text-sm font-bold text-[var(--ink)]">Chuyển khoản QR qua cổng SePay (Sandbox)</h4>
                    <p className="text-xs text-[var(--ink-2)]">
                      Chuyển thẳng sang cổng SePay để quét mã QR (hỗ trợ tiền ảo thử nghiệm)
                    </p>
                  </div>
                </div>
                <span className="pay-logo bg-[#005BAA]">SEPAY</span>
              </label>
            </div>
          </div>

          <div className="card p-5 md:p-6 bg-[var(--surface)] border border-[var(--line)]">
            <h3 className="font-bold text-sm text-[var(--ink)] mb-2">Lời nhắn cho nhà hàng / Shipper (nếu có)</h3>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Lấy nhiều ớt, giao trước 12h, gọi trước khi đến..."
              className="textarea w-full text-sm h-20"
              maxLength={255}
            />
          </div>
        </div>

        <OrderSummarySidebar
          cart={cart}
          preview={preview}
          previewLoading={previewLoading}
          previewError={previewError}
          selectedAddressId={selectedAddressId}
          isSubmitting={isSubmitting}
          onPlaceOrder={handlePlaceOrder}
        />
      </div>

      <VoucherPickerModal
        voucherModalType={voucherModalType}
        loadingVouchers={loadingVouchers}
        vouchers={voucherModalType === 'PRODUCT' ? productVouchers : shippingVouchers}
        selectedCode={voucherModalType === 'PRODUCT' ? productVoucherCode : shippingVoucherCode}
        onSelectCode={(nextCode) => {
          if (voucherModalType === 'PRODUCT') {
            setProductVoucherCode(nextCode);
          } else {
            setShippingVoucherCode(nextCode);
          }
        }}
        onClose={() => setVoucherModalType(null)}
      />
    </div>
  );
};
