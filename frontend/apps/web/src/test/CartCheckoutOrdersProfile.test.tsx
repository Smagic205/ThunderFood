import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { CartPage } from '@/features/cart/pages/CartPage';
import { CheckoutPage } from '@/features/checkout/pages/CheckoutPage';
import { OrdersPage } from '@/features/account/pages/OrdersPage';
import { ProfilePage } from '@/features/account/pages/ProfilePage';
import { useAuthStore } from '@/app/store/authStore';
import { useCartStore } from '@/shared/stores/cartStore';
import { useToastStore } from '@/shared/stores/toastStore';
import { appQueryClient } from '@/shared/config/queryClient';
import { addressApi } from '@/shared/api/addressApi';
import { voucherApi } from '@/shared/api/voucherApi';
import { orderApi } from '@/shared/api/orderApi';
import { paymentApi } from '@/shared/api/paymentApi';
import { userApi } from '@/shared/api/userApi';

vi.mock('@/shared/api/addressApi', () => ({
  addressApi: {
    getMyAddresses: vi.fn(),
    getServiceWards: vi.fn(),
  },
}));

vi.mock('@/shared/api/voucherApi', () => ({
  voucherApi: {
    getAvailableVouchers: vi.fn(),
  },
}));

vi.mock('@/shared/api/orderApi', () => ({
  orderApi: {
    previewCheckout: vi.fn(),
    placeOrder: vi.fn(),
    getMyOrders: vi.fn(),
    getOrderDetail: vi.fn(),
    getOrderTracking: vi.fn(),
    cancelOrder: vi.fn(),
  },
}));

vi.mock('@/shared/api/paymentApi', () => ({
  paymentApi: {
    initGatewayCheckout: vi.fn(),
    submitSepayCheckoutForm: vi.fn(),
    verifyGatewayOrder: vi.fn(),
  },
}));

vi.mock('@/shared/api/userApi', () => ({
  userApi: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    uploadAvatar: vi.fn(),
    changePassword: vi.fn(),
  },
}));

const sampleCart = {
  cartId: 1,
  items: [
    {
      id: 10,
      productId: 100,
      productName: 'Burger Gà Giòn',
      productSlug: 'burger-ga-gion',
      imageUrl: null,
      price: 65000,
      originalPrice: 75000,
      quantity: 2,
      subtotal: 130000,
      isAvailable: true,
      stockQuantity: 10,
    },
  ],
  totalItems: 1,
  totalQuantity: 2,
  subtotal: 130000,
  discountTotal: 0,
  finalAmount: 130000,
};

describe('Core Web Flows: Cart, Checkout, Orders, SePay, Profile & Logout Cache', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appQueryClient.clear();
    localStorage.clear();
    useToastStore.setState({ toasts: [] });
    useAuthStore.setState({
      user: {
        id: 7,
        email: 'customer@thunderfood.vn',
        name: 'Khách Hàng A',
        fullName: 'Khách Hàng A',
        phone: '0912345678',
        role: 'CUSTOMER',
        authProvider: 'LOCAL',
        status: 'ACTIVE',
      },
      accessToken: 'jwt-token',
      isAuthenticated: true,
      rememberSession: true,
      isHydrating: false,
    });
    useCartStore.setState({
      cart: sampleCart,
      totalQuantity: 2,
      isLoading: false,
      fetchCart: vi.fn().mockResolvedValue(undefined),
      fetchCartCount: vi.fn().mockResolvedValue(undefined),
      updateQuantity: vi.fn().mockResolvedValue(undefined),
      removeItem: vi.fn().mockResolvedValue(undefined),
      clearCart: vi.fn().mockResolvedValue(undefined),
      resetCart: vi.fn(),
    });
  });

  it('CartPage hiển thị món ăn, cập nhật số lượng và chặn checkout khi có món ngưng bán', async () => {
    render(
      <MemoryRouter initialEntries={['/cart']}>
        <Routes>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<p>Trang thanh toán</p>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Burger Gà Giòn')).toBeInTheDocument();
    const plusBtn = screen.getByRole('button', { name: 'Tăng' });
    fireEvent.click(plusBtn);

    await waitFor(() => {
      expect(useCartStore.getState().updateQuantity).toHaveBeenCalledWith(10, 3);
    });

    // Giả lập món hết hàng -> chặn sang trang thanh toán
    act(() => {
      useCartStore.setState({
        cart: {
          ...sampleCart,
          items: [{ ...sampleCart.items[0], isAvailable: false, stockQuantity: 0 }],
        },
      });
    });
    expect(await screen.findByText('Tạm ngưng kinh doanh')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tiến hành đặt hàng/i }));
    expect(screen.queryByText('Trang thanh toán')).not.toBeInTheDocument();
  });

  it('CheckoutPage tính preview và chuyển sang cổng SePay khi chọn thanh toán SEPAY', async () => {
    const sampleAddress = {
      id: 21,
      receiverName: 'Khách Hàng A',
      phone: '0912345678',
      detailAddress: '120 Yên Lãng',
      ward: {
        id: 1,
        wardName: 'Yên Lãng',
        type: 'PHUONG',
        displayName: 'Phường Yên Lãng',
        shippingFee: 20000,
        isActive: true,
      },
      fullAddress: '120 Yên Lãng, Phường Yên Lãng, Hà Nội',
      isDefault: true,
      createdAt: null,
    };
    vi.mocked(addressApi.getMyAddresses).mockResolvedValue([sampleAddress]);
    vi.mocked(voucherApi.getAvailableVouchers).mockResolvedValue([]);
    vi.mocked(orderApi.previewCheckout).mockResolvedValue({
      subtotalAmount: 130000,
      discountAmount: 0,
      originalShippingFee: 20000,
      thresholdShippingDiscount: 0,
      voucherShippingDiscount: 0,
      finalShippingFee: 20000,
      totalAmount: 150000,
      isFreeShippingByThreshold: false,
      freeShippingThreshold: 200000,
      amountNeededForFreeShip: 70000,
      productVoucher: null,
      shippingVoucher: null,
      items: sampleCart.items,
      shippingAddress: sampleAddress,
    });
    vi.mocked(orderApi.placeOrder).mockResolvedValue({
      id: 301,
      orderCode: 'TF-301',
      createdAt: '2026-12-01T10:00:00',
      deliveredAt: null,
      status: 'PENDING',
      paymentMethod: 'SEPAY',
      paymentStatus: 'UNPAID',
      note: null,
      receiverName: 'Khách Hàng A',
      receiverPhone: '0912345678',
      shippingAddress: '120 Yên Lãng, Phường Yên Lãng, Hà Nội',
      subtotalAmount: 130000,
      discountAmount: 0,
      originalShippingFee: 20000,
      shippingFee: 20000,
      totalAmount: 150000,
      productVoucher: null,
      shippingVoucher: null,
      items: [],
    });
    vi.mocked(paymentApi.initGatewayCheckout).mockResolvedValue({
      orderId: 301,
      orderCode: 'TF-301',
      amount: 150000,
      checkoutUrl: 'https://pay-sandbox.sepay.vn/v1/checkout/init',
      fields: { order_invoice_number: 'TF-301' },
      sandboxMode: true,
    });

    render(
      <MemoryRouter initialEntries={['/checkout']}>
        <CheckoutPage />
      </MemoryRouter>
    );

    expect(await screen.findByText(/120 Yên Lãng/)).toBeInTheDocument();
    expect(await screen.findByText(/150\.000đ/)).toBeInTheDocument();

    const sepayRadio = screen.getByDisplayValue('SEPAY');
    fireEvent.click(sepayRadio);

    fireEvent.click(screen.getByRole('button', { name: /Đặt hàng|Thanh toán/i }));

    await waitFor(() => {
      expect(orderApi.placeOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          addressId: 21,
          paymentMethod: 'SEPAY',
        })
      );
      expect(paymentApi.initGatewayCheckout).toHaveBeenCalledWith(301, window.location.origin);
      expect(paymentApi.submitSepayCheckoutForm).toHaveBeenCalledWith(
        'https://pay-sandbox.sepay.vn/v1/checkout/init',
        { order_invoice_number: 'TF-301' }
      );
    });
  });

  it('OrdersPage xử lý callback SePay success và nút Thanh toán SePay', async () => {
    vi.mocked(paymentApi.verifyGatewayOrder).mockResolvedValue({
      orderId: 101,
      orderCode: 'TF-101',
      paymentMethod: 'SEPAY',
      paymentStatus: 'PAID',
      orderStatus: 'PENDING',
      amount: 150000,
      transactionCode: 'TX-101',
      paidAt: '2026-12-01T10:05:00',
    });
    vi.mocked(orderApi.getMyOrders).mockResolvedValue({
      content: [
        {
          id: 102,
          orderCode: 'TF-102',
          createdAt: '2026-12-01T10:00:00',
          status: 'PENDING',
          paymentMethod: 'SEPAY',
          paymentStatus: 'UNPAID',
          totalItems: 1,
          totalAmount: 90000,
          previewItems: [
            {
              productId: 1,
              productName: 'Khoai Tây Chiên',
              productSlug: 'khoai-tay-chien',
              imageUrl: null,
              quantity: 1,
              productPrice: 90000,
              lineTotal: 90000,
            },
          ],
        },
      ],
      pagination: {
        page: 0,
        size: 10,
        totalElements: 1,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      },
    });
    vi.mocked(paymentApi.initGatewayCheckout).mockResolvedValue({
      orderId: 102,
      orderCode: 'TF-102',
      amount: 90000,
      checkoutUrl: 'https://pay-sandbox.sepay.vn/v1/checkout/init',
      fields: { order_invoice_number: 'TF-102' },
      sandboxMode: true,
    });

    render(
      <QueryClientProvider client={appQueryClient}>
        <MemoryRouter initialEntries={['/account/orders?sepayStatus=success&orderId=101']}>
          <OrdersPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(paymentApi.verifyGatewayOrder).toHaveBeenCalledWith(101);
    });

    const payBtn = await screen.findByRole('button', { name: /Thanh toán SePay/i });
    fireEvent.click(payBtn);

    await waitFor(() => {
      expect(paymentApi.initGatewayCheckout).toHaveBeenCalledWith(102, window.location.origin);
      expect(paymentApi.submitSepayCheckoutForm).toHaveBeenCalled();
    });
  });

  it('ProfilePage gọi userApi.changePassword thật và logout xóa cache React Query', async () => {
    vi.mocked(userApi.getProfile).mockResolvedValue({
      id: 7,
      fullName: 'Khách Hàng A',
      email: 'customer@thunderfood.vn',
      phone: '0912345678',
      avatarUrl: null,
      role: 'CUSTOMER',
      authProvider: 'LOCAL',
      status: 'ACTIVE',
      createdAt: '2026-10-15 08:00:00',
      updatedAt: '2026-10-15 08:00:00',
    });
    vi.mocked(userApi.changePassword).mockResolvedValue(undefined);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(userApi.getProfile).toHaveBeenCalled();
    });

    fireEvent.change(screen.getByPlaceholderText('Nhập mật khẩu đang dùng'), {
      target: { value: 'OldPass@123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Tối thiểu 8 ký tự chữ, số & ký hiệu'), {
      target: { value: 'NewPass@123' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nhập lại chính xác mật khẩu mới'), {
      target: { value: 'NewPass@123' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cập nhật mật khẩu' }));

    await waitFor(() => {
      expect(userApi.changePassword).toHaveBeenCalledWith({
        currentPassword: 'OldPass@123',
        newPassword: 'NewPass@123',
      });
    });

    appQueryClient.setQueryData(['my-orders'], { content: ['cached'] });
    useAuthStore.getState().logout();
    expect(appQueryClient.getQueryData(['my-orders'])).toBeUndefined();
    expect(appQueryClient.getQueryCache().findAll()).toHaveLength(0);
  });
});
