import React from 'react';
import { AlertCircle, Loader2, Receipt, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/app/store/authStore';
import { ReviewOrderModal } from '../components/ReviewOrderModal';
import { OrderListCard } from '../components/OrderListCard';
import { OrderDetailModal } from '../components/OrderDetailModal';
import { CancelOrderModal } from '../components/CancelOrderModal';
import { useCustomerOrders, type OrderTab } from '../hooks/useCustomerOrders';
import { isOrderMarkedReviewed } from '../utils/reviewProgress';

const ORDER_TABS: Array<{ key: OrderTab; label: string }> = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'PENDING', label: 'Chờ xác nhận' },
  { key: 'CONFIRMED', label: 'Đã nhận đơn' },
  { key: 'SHIPPING', label: 'Đang giao' },
  { key: 'DELIVERED', label: 'Đã giao' },
  { key: 'CANCELLED', label: 'Đã hủy' },
];

export const OrdersPage: React.FC = () => {
  const { user } = useAuthStore();
  const {
    activeTab,
    setActiveTab,
    setPage,
    orders,
    pagination,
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
  } = useCustomerOrders();

  return (
    <div>
      <div className="page-h" style={{ marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>Đơn hàng của tôi</h1>
          <p className="muted" style={{ fontSize: '14.5px', marginTop: 4 }}>
            Theo dõi tiến trình các món đang giao và xem lại lịch sử các đơn đã đặt.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 scrollbar-none">
        {ORDER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => {
              setActiveTab(tab.key);
              setPage(0);
            }}
            className={`chip cursor-pointer text-sm font-semibold px-4 py-2 rounded-full border transition-all ${
              activeTab === tab.key
                ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                : 'bg-[var(--surface)] text-[var(--ink-2)] border-[var(--line)] hover:border-[var(--ink-3)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="py-24 text-center">
          <Loader2 size={36} className="animate-spin text-[var(--volt)] mx-auto mb-3" />
          <p className="text-[var(--ink-2)] font-medium">Đang tải lịch sử đơn hàng...</p>
        </div>
      ) : isError ? (
        <div className="card p-8 text-center text-red-500">
          <AlertCircle size={32} className="mx-auto mb-2" />
          <p>Không thể tải dữ liệu đơn hàng. Vui lòng thử lại sau.</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="empty card">
          <div className="art-wrap text-[#2450D6] bg-blue-50 dark:bg-blue-950/40">
            <Receipt size={48} />
          </div>
          <h3>Chưa có đơn hàng nào</h3>
          <p>Các đơn hàng bạn đặt sẽ được lưu trữ và hiển thị chi tiết tại đây.</p>
          <Link className="btn btn-primary mt-2" to="/menu">
            <ShoppingBag size={18} />
            <span>Khám phá thực đơn ngay</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isReviewed =
              reviewedOrderIds.includes(order.id) ||
              (user?.id !== undefined && isOrderMarkedReviewed(user.id, order.id));

            return (
              <OrderListCard
                key={order.id}
                order={order}
                isReviewed={isReviewed}
                isPayingSepay={payingOrderId === order.id}
                onReview={() => setReviewOrder({ id: order.id, code: order.orderCode })}
                onPayWithSepay={() => handlePayWithSepay(order.id)}
                onCancel={() => handleOpenCancelModal(order.id)}
                onOpenDetail={() => handleOpenDetail(order.id)}
              />
            );
          })}

          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center items-center gap-2 pt-6">
              <button
                type="button"
                disabled={!pagination.hasPrevious}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="btn btn-sm btn-ghost text-xs"
              >
                Trang trước
              </button>
              <span className="text-xs text-[var(--ink-2)] font-medium">
                Trang {pagination.page + 1} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={!pagination.hasNext}
                onClick={() => setPage((p) => p + 1)}
                className="btn btn-sm btn-ghost text-xs"
              >
                Trang sau
              </button>
            </div>
          )}
        </div>
      )}

      <OrderDetailModal
        isOpen={Boolean(selectedOrderId)}
        loadingDetail={loadingDetail}
        detailData={detailData}
        trackingData={trackingData}
        onClose={handleCloseDetail}
        onRequestCancel={handleOpenCancelModal}
      />

      <CancelOrderModal
        isOpen={cancelModalOpen}
        cancelReason={cancelReason}
        isCancelling={isCancelling}
        onReasonChange={setCancelReason}
        onClose={handleCloseCancelModal}
        onConfirm={handleConfirmCancel}
      />

      {reviewOrder && user?.id !== undefined && (
        <ReviewOrderModal
          orderId={reviewOrder.id}
          orderCode={reviewOrder.code}
          userId={user.id}
          onClose={() => setReviewOrder(null)}
          onOrderReviewed={(orderId) => {
            setReviewedOrderIds((current) =>
              current.includes(orderId) ? current : [...current, orderId]
            );
          }}
        />
      )}
    </div>
  );
};
