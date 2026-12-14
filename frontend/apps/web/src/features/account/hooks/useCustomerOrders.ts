import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { getErrorMessage } from '@thunderfood/api';
import { orderApi, type OrderResponse, type OrderTrackingResponse } from '@/shared/api/orderApi';
import { paymentApi } from '@/shared/api/paymentApi';
import { useToastStore } from '@/shared/stores/toastStore';

export type OrderTab = 'ALL' | 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED';

export const formatItemPrice = (value?: number | string | null) => {
  if (value === null || value === undefined || value === '') return '—';
  const amount = Number(value);
  return Number.isFinite(amount) ? amount.toLocaleString('vi-VN') : '—';
};

export function useCustomerOrders() {
  const queryClient = useQueryClient();
  const { showToast } = useToastStore();

  const [activeTab, setActiveTab] = useState<OrderTab>('ALL');
  const [page, setPage] = useState(0);
  const [reviewOrder, setReviewOrder] = useState<{ id: number; code: string } | null>(null);
  const [reviewedOrderIds, setReviewedOrderIds] = useState<number[]>([]);

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [detailData, setDetailData] = useState<OrderResponse | null>(null);
  const [trackingData, setTrackingData] = useState<OrderTrackingResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [searchParams, setSearchParams] = useSearchParams();
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelOrderId, setCancelOrderId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isCancelling, setIsCancelling] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState<number | null>(null);

  useEffect(() => {
    const sepayStatus = searchParams.get('sepayStatus');
    const sepayOrderIdParam = searchParams.get('orderId');
    if (!sepayStatus) return;

    const cleanParams = () => {
      const next = new URLSearchParams(searchParams);
      next.delete('sepayStatus');
      next.delete('orderId');
      setSearchParams(next, { replace: true });
    };

    if (sepayStatus === 'success' && sepayOrderIdParam) {
      const numericOrderId = Number(sepayOrderIdParam);
      if (Number.isFinite(numericOrderId) && numericOrderId > 0) {
        paymentApi
          .verifyGatewayOrder(numericOrderId)
          .then((res) => {
            if (res.paymentStatus === 'PAID') {
              showToast(`Thanh toán SePay thành công cho đơn #${res.orderCode}!`, 'success');
            } else {
              showToast('Đã ghi nhận kết quả từ SePay, đang chờ xác nhận thanh toán.', 'info');
            }
            queryClient.invalidateQueries({ queryKey: ['my-orders'] });
          })
          .catch(() => {
            showToast('Đang đồng bộ trạng thái thanh toán SePay...', 'info');
            queryClient.invalidateQueries({ queryKey: ['my-orders'] });
          })
          .finally(cleanParams);
        return;
      }
    } else if (sepayStatus === 'error') {
      showToast('Thanh toán SePay thất bại. Vui lòng thử lại.', 'error');
    } else if (sepayStatus === 'cancel') {
      showToast('Bạn đã hủy phiên thanh toán SePay. Có thể bấm Thanh toán SePay để thử lại.', 'info');
    }

    cleanParams();
  }, [searchParams, setSearchParams, queryClient, showToast]);

  const handlePayWithSepay = async (orderId: number) => {
    try {
      setPayingOrderId(orderId);
      const gateway = await paymentApi.initGatewayCheckout(orderId, window.location.origin);
      paymentApi.submitSepayCheckoutForm(gateway.checkoutUrl, gateway.fields);
    } catch (err: unknown) {
      showToast(getErrorMessage(err, 'Không thể kết nối cổng thanh toán SePay'), 'error');
      setPayingOrderId(null);
    }
  };

  const { data: ordersData, isLoading, isError } = useQuery({
    queryKey: ['my-orders', activeTab, page],
    queryFn: () =>
      orderApi.getMyOrders({
        status: activeTab === 'ALL' ? undefined : activeTab,
        page,
        size: 10,
      }),
  });

  const handleOpenDetail = async (orderId: number) => {
    setSelectedOrderId(orderId);
    setLoadingDetail(true);
    try {
      const [orderRes, trackRes] = await Promise.all([
        orderApi.getOrderDetail(orderId),
        orderApi.getOrderTracking(orderId).catch(() => null),
      ]);
      setDetailData(orderRes);
      setTrackingData(trackRes);
    } catch (err: unknown) {
      showToast(getErrorMessage(err, 'Không thể lấy thông tin chi tiết đơn hàng'), 'error');
      setSelectedOrderId(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCloseDetail = () => {
    setSelectedOrderId(null);
    setDetailData(null);
    setTrackingData(null);
  };

  const handleOpenCancelModal = (orderId: number) => {
    setCancelOrderId(orderId);
    setCancelModalOpen(true);
  };

  const handleCloseCancelModal = () => {
    setCancelModalOpen(false);
    setCancelOrderId(null);
    setCancelReason('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelOrderId || !cancelReason.trim()) {
      showToast('Vui lòng nhập lý do hủy đơn hàng', 'error');
      return;
    }

    try {
      setIsCancelling(true);
      await orderApi.cancelOrder(cancelOrderId, { reason: cancelReason.trim() });
      showToast('Đã hủy đơn hàng thành công', 'success');
      const cancelledId = cancelOrderId;
      handleCloseCancelModal();

      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
      if (selectedOrderId === cancelledId) {
        handleOpenDetail(cancelledId);
      }
    } catch (err: unknown) {
      showToast(getErrorMessage(err, 'Không thể hủy đơn hàng'), 'error');
    } finally {
      setIsCancelling(false);
    }
  };

  return {
    activeTab,
    setActiveTab,
    page,
    setPage,
    orders: ordersData?.content || [],
    pagination: ordersData?.pagination,
    isLoading,
    isError,
    reviewOrder,
    setReviewOrder,
    reviewedOrderIds,
    setReviewedOrderIds,
    selectedOrderId,
    detailData,
    trackingData,
    loadingDetail,
    handleOpenDetail,
    handleCloseDetail,
    cancelModalOpen,
    cancelReason,
    setCancelReason,
    isCancelling,
    handleOpenCancelModal,
    handleCloseCancelModal,
    handleConfirmCancel,
    payingOrderId,
    handlePayWithSepay,
  };
}
