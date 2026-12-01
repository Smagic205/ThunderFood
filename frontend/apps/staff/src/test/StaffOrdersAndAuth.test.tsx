import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { OrdersPage } from '@/features/orders/pages/OrdersPage';
import { staffOrderApi } from '@/features/orders/api/staffOrderApi';
import { addressApi } from '@/shared/api/addressApi';
import { useAuthStore } from '@/features/auth/store/authStore';
import { appQueryClient } from '@/shared/config/queryClient';

vi.mock('@/features/orders/api/staffOrderApi', () => ({
  staffOrderApi: {
    getOrders: vi.fn(),
    getOpenPackages: vi.fn(),
    getOrderDetail: vi.fn(),
    confirmOrder: vi.fn(),
    cancelOrder: vi.fn(),
  },
}));

vi.mock('@/shared/api/addressApi', () => ({
  addressApi: {
    getServiceWards: vi.fn(),
  },
}));

describe('Staff OrdersPage & Auth Cache', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appQueryClient.clear();
    useAuthStore.setState({
      user: { id: 10, email: 'staff@thunderfood.vn', fullName: 'Nhân viên A', role: 'STAFF' },
      token: 'staff-token',
      isAuthenticated: true,
      isHydrating: false,
    });

    vi.mocked(addressApi.getServiceWards).mockResolvedValue([
      {
        id: 1,
        wardName: 'Trung Tự',
        type: 'PHUONG',
        displayName: 'Phường Trung Tự',
        shippingFee: 20000,
        isActive: true,
      },
      {
        id: 2,
        wardName: 'Cổ Loa',
        type: 'XA',
        displayName: 'Xã Cổ Loa',
        shippingFee: 30000,
        isActive: true,
      },
    ]);

    vi.mocked(staffOrderApi.getOpenPackages).mockResolvedValue([]);
    vi.mocked(staffOrderApi.getOrders).mockResolvedValue({
      content: [
        {
          id: 501,
          orderCode: 'TF-501',
          createdAt: '2026-12-01T10:00:00',
          customerName: 'Nguyễn Văn Khách',
          receiverName: 'Nguyễn Văn Khách',
          receiverPhone: '0912345678',
          shippingAddress: '12 Chùa Bộc, Trung Tự, Đống Đa',
          wardName: 'Trung Tự',
          status: 'PENDING',
          paymentMethod: 'COD',
          paymentStatus: 'UNPAID',
          totalItems: 2,
          totalAmount: 145000,
          packageCode: null,
        },
      ],
      pagination: {
        page: 0,
        size: 15,
        totalElements: 1,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      },
    });
  });

  it('gửi ward.wardName (không kèm tiền tố Phường/Xã) khi lọc phường ở Staff OrdersPage', async () => {
    render(
      <QueryClientProvider client={appQueryClient}>
        <MemoryRouter>
          <OrdersPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText('TF-501')).toBeInTheDocument();

    const wardSelect = await screen.findByDisplayValue('Tất cả Phường/Xã');
    await waitFor(() => {
      expect(screen.getByRole('option', { name: 'Phường Trung Tự' })).toBeInTheDocument();
    });

    fireEvent.change(wardSelect, { target: { value: 'Trung Tự' } });

    await waitFor(() => {
      expect(staffOrderApi.getOrders).toHaveBeenLastCalledWith(
        expect.objectContaining({
          ward: 'Trung Tự',
          page: 0,
          size: 15,
        })
      );
    });
  });

  it('logout xóa sạch cache React Query của Staff', () => {
    appQueryClient.setQueryData(['staff-orders'], { content: ['cached'] });
    expect(appQueryClient.getQueryData(['staff-orders'])).toBeDefined();

    useAuthStore.getState().logout();

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().token).toBeNull();
    expect(appQueryClient.getQueryData(['staff-orders'])).toBeUndefined();
    expect(appQueryClient.getQueryCache().findAll()).toHaveLength(0);
  });
});
