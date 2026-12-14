import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage, getErrorStatus } from '@thunderfood/api';
import { useCartStore } from '@/shared/stores/cartStore';
import { useToastStore } from '@/shared/stores/toastStore';
import { addressApi, type CustomerAddress } from '@/shared/api/addressApi';
import { voucherApi, type VoucherClientResponse } from '@/shared/api/voucherApi';
import { orderApi, type CheckoutPreviewResponse, type PlaceOrderRequest } from '@/shared/api/orderApi';
import { paymentApi } from '@/shared/api/paymentApi';

const createIdempotencyKey = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `tf-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;

export function useCheckout() {
  const navigate = useNavigate();
  const { cart, fetchCart, resetCart, fetchCartCount } = useCartStore();
  const { showToast } = useToastStore();

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [loadingAddresses, setLoadingAddresses] = useState(true);

  const [availableVouchers, setAvailableVouchers] = useState<VoucherClientResponse[]>([]);
  const [loadingVouchers, setLoadingVouchers] = useState(false);
  const [productVoucherCode, setProductVoucherCode] = useState('');
  const [shippingVoucherCode, setShippingVoucherCode] = useState('');
  const [voucherModalType, setVoucherModalType] = useState<'PRODUCT' | 'SHIPPING' | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'SEPAY'>('COD');
  const [note, setNote] = useState('');

  const [preview, setPreview] = useState<CheckoutPreviewResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const idempotencyKeyRef = useRef<string>(createIdempotencyKey());

  useEffect(() => {
    idempotencyKeyRef.current = createIdempotencyKey();
  }, [selectedAddressId, productVoucherCode, shippingVoucherCode, paymentMethod, note, cart]);

  const loadAddresses = useCallback(async () => {
    try {
      setLoadingAddresses(true);
      const list = await addressApi.getMyAddresses();
      setAddresses(list);
      const defaultAddr = list.find((a) => a.isDefault) || list[0];
      if (defaultAddr) {
        setSelectedAddressId(defaultAddr.id);
      }
    } catch (err: unknown) {
      showToast(getErrorMessage(err, 'Không thể tải danh sách địa chỉ nhận hàng'), 'error');
    } finally {
      setLoadingAddresses(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchCart();
    loadAddresses();
  }, [fetchCart, loadAddresses]);

  useEffect(() => {
    const subtotal = cart?.subtotal || 0;
    setLoadingVouchers(true);
    voucherApi
      .getAvailableVouchers(subtotal)
      .then(setAvailableVouchers)
      .catch(() => {})
      .finally(() => setLoadingVouchers(false));
  }, [cart?.subtotal]);

  useEffect(() => {
    if (!selectedAddressId || !cart || cart.items.length === 0) {
      setPreview(null);
      return;
    }

    let active = true;
    setPreviewLoading(true);
    setPreviewError(null);

    orderApi
      .previewCheckout({
        addressId: selectedAddressId,
        productVoucherCode: productVoucherCode.trim() || undefined,
        shippingVoucherCode: shippingVoucherCode.trim() || undefined,
      })
      .then((res) => {
        if (active) {
          setPreview(res);
          setPreviewError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setPreviewError(getErrorMessage(err, 'Không thể tính toán chi phí đơn hàng'));
        }
      })
      .finally(() => {
        if (active) setPreviewLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedAddressId, productVoucherCode, shippingVoucherCode, cart]);

  const handlePlaceOrder = async () => {
    if (isSubmitting) return;

    if (!selectedAddressId) {
      showToast('Vui lòng chọn địa chỉ nhận hàng', 'error');
      return;
    }

    if (!cart || cart.items.length === 0) {
      showToast('Giỏ hàng của bạn đang trống', 'error');
      navigate('/cart');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload: PlaceOrderRequest = {
        addressId: selectedAddressId,
        productVoucherCode: productVoucherCode.trim() || undefined,
        shippingVoucherCode: shippingVoucherCode.trim() || undefined,
        paymentMethod,
        note: note.trim() || undefined,
        idempotencyKey: idempotencyKeyRef.current,
      };

      const order = await orderApi.placeOrder(payload);
      resetCart();
      fetchCartCount();

      if (paymentMethod === 'SEPAY') {
        try {
          const gateway = await paymentApi.initGatewayCheckout(order.id, window.location.origin);
          paymentApi.submitSepayCheckoutForm(gateway.checkoutUrl, gateway.fields);
          return;
        } catch (gwErr: unknown) {
          showToast(
            getErrorMessage(
              gwErr,
              'Đã tạo đơn nhưng không thể chuyển sang SePay. Bạn có thể thanh toán lại ở mục Đơn hàng.'
            ),
            'error'
          );
          navigate('/account/orders');
          return;
        }
      }

      showToast('Đặt hàng thành công! Mã đơn: ' + order.orderCode, 'success');
      navigate('/account/orders');
    } catch (err: unknown) {
      const status = getErrorStatus(err);
      if (status && status >= 400 && status < 500) {
        idempotencyKeyRef.current = createIdempotencyKey();
      }
      showToast(getErrorMessage(err, 'Đặt hàng thất bại, vui lòng thử lại'), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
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
  };
}
