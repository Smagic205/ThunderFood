import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { SettingsPage } from '@/features/settings/pages/SettingsPage';
import { settingsApi } from '@/features/settings/api/settingsApi';
import { OrderDetailModal } from '@/features/dashboard/components/OrderDetailModal';
import { ordersApi } from '@/features/orders/api/ordersApi';
import { useAuthStore } from '@/app/store/authStore';
import { appQueryClient } from '@/shared/config/queryClient';

vi.mock('@/features/settings/api/settingsApi', () => ({
  settingsApi: {
    getAllSettings: vi.fn(),
    updateSettings: vi.fn(),
    getDistricts: vi.fn(),
    getWards: vi.fn(),
    updateShippingFee: vi.fn(),
    toggleWardActive: vi.fn(),
  },
}));

vi.mock('@/features/orders/api/ordersApi', () => ({
  ordersApi: {
    getOrders: vi.fn(),
    getOrderByCode: vi.fn(),
  },
}));

describe('Admin SettingsPage, OrderDetailModal & Logout Cache', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appQueryClient.clear();
    sessionStorage.clear();
    useAuthStore.setState({
      user: { id: 1, email: 'admin@thunderfood.vn', fullName: 'Quản trị viên', role: 'ADMIN', avatarUrl: null },
      accessToken: 'admin-token',
      isAuthenticated: true,
      isHydrating: false,
    });

    vi.mocked(settingsApi.getAllSettings).mockResolvedValue([
      { id: 1, key: 'FREESHIP_THRESHOLD', value: '200000' },
      { id: 2, key: 'DEFAULT_SHIPPING_FEE', value: '15000' },
    ]);
    vi.mocked(settingsApi.getDistricts).mockResolvedValue(['Đống Đa']);
    vi.mocked(settingsApi.getWards).mockResolvedValue({
      content: [
        { id: 11, district: 'Đống Đa', wardName: 'Trung Tự', shippingFee: 20000, isActive: true },
      ],
      pagination: {
        page: 0,
        size: 10,
        totalElements: 25,
        totalPages: 3,
        hasNext: true,
        hasPrevious: false,
      },
    });
  });

  it('SettingsPage đọc đúng cấu trúc pagination và await updateShippingFee trong EditShippingFeeModal', async () => {
    vi.mocked(settingsApi.updateShippingFee)
      .mockRejectedValueOnce(new Error('Phí ship vượt giới hạn'))
      .mockResolvedValueOnce({
        id: 11,
        district: 'Đống Đa',
        wardName: 'Trung Tự',
        shippingFee: 25000,
        isActive: true,
      });

    render(
      <QueryClientProvider client={appQueryClient}>
        <MemoryRouter>
          <SettingsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const wardsTab = await screen.findByRole('button', { name: /Khu vực & Phí giao hàng \(25\)/i });
    fireEvent.click(wardsTab);

    expect(await screen.findByText(/Trang 1 \/ 3 \(Tổng 25 phường\/xã\)/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sửa phí/i }));
    const dialog = await screen.findByRole('dialog');
    const feeInput = dialog.querySelector('input[type="number"]') as HTMLInputElement;
    fireEvent.change(feeInput, { target: { value: '25000' } });

    // Lần 1 API lỗi: modal phải giữ nguyên và hiển thị thông báo lỗi nhờ await mutateAsync
    fireEvent.submit(dialog.querySelector('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Phí ship vượt giới hạn');
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Lần 2 API thành công: modal đóng lại
    fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(settingsApi.updateShippingFee).toHaveBeenCalledWith(11, 25000);
  });

  it('OrderDetailModal tải dữ liệu thật từ ordersApi.getOrderByCode thay vì hardcode giả', async () => {
    vi.mocked(ordersApi.getOrderByCode).mockResolvedValue({
      id: 88,
      orderCode: 'TF-20261201-88',
      userId: 5,
      customer: 'Trần Thị B',
      receiverName: 'Trần Thị B',
      receiverPhone: '0988111222',
      shippingAddress: '86 Hàng Bài, Hoàn Kiếm, Hà Nội',
      items: [
        {
          productId: 101,
          productName: 'Gà Rán Giòn Cay',
          productPrice: 75000,
          quantity: 2,
          lineTotal: 150000,
        },
      ],
      itemCount: 2,
      subtotalAmount: 150000,
      discountAmount: 10000,
      discountShippingAmount: 0,
      shippingFee: 15000,
      totalAmount: 155000,
      status: 'DELIVERED',
      paymentMethod: 'SEPAY',
      paymentStatus: 'PAID',
      createdAt: '2026-12-01 12:00:00',
      history: [
        { status: 'PENDING', createdAt: '2026-12-01 12:00:00', note: 'Khách đặt đơn' },
        { status: 'DELIVERED', createdAt: '2026-12-01 12:35:00', note: 'Giao thành công' },
      ],
    });

    render(
      <QueryClientProvider client={appQueryClient}>
        <MemoryRouter>
          <OrderDetailModal
            order={{
              id: 88,
              orderCode: 'TF-20261201-88',
              customerName: 'Trần Thị B',
              receiverPhone: '0988111222',
              totalAmount: 155000,
              status: 'DELIVERED',
              itemCount: 2,
              createdAt: '2026-12-01 12:00:00',
            }}
            onClose={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/86 Hàng Bài, Hoàn Kiếm, Hà Nội/)).toBeInTheDocument();
    expect(screen.getByText(/Gà Rán Giòn Cay × 2/)).toBeInTheDocument();
    expect(screen.getByText(/Chuyển khoản ngân hàng \(SePay\)/)).toBeInTheDocument();
    expect(screen.queryByText(/Burger Bò Double Cheese/)).not.toBeInTheDocument();
    expect(screen.queryByText(/123 Nguyễn Thị Minh Khai/)).not.toBeInTheDocument();
  });

  it('logout xóa sạch cache React Query của Admin', () => {
    appQueryClient.setQueryData(['admin-wards'], { content: ['cached'] });
    useAuthStore.getState().logout();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(appQueryClient.getQueryData(['admin-wards'])).toBeUndefined();
    expect(appQueryClient.getQueryCache().findAll()).toHaveLength(0);
  });
});
