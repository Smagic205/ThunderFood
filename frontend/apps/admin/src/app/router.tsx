import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AdminLayout } from '@/shared/components/layout/AdminLayout';
import { AdminRoute } from '@/shared/components/layout/AdminRoute';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const ForgotPage = lazy(() => import('@/features/auth/pages/ForgotPage').then((m) => ({ default: m.ForgotPage })));
const DashboardPage = lazy(() => import('@/features/dashboard/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OrdersPage = lazy(() => import('@/features/orders/pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const PackagesPage = lazy(() => import('@/features/packages/pages/PackagesPage').then((m) => ({ default: m.PackagesPage })));
const ProductsPage = lazy(() => import('@/features/catalog/pages/ProductsPage').then((m) => ({ default: m.ProductsPage })));
const CategoriesPage = lazy(() => import('@/features/catalog/pages/CategoriesPage').then((m) => ({ default: m.CategoriesPage })));
const VouchersPage = lazy(() => import('@/features/vouchers/pages/VouchersPage').then((m) => ({ default: m.VouchersPage })));
const StaffsPage = lazy(() => import('@/features/staffs/pages/StaffsPage').then((m) => ({ default: m.StaffsPage })));
const ReviewsPage = lazy(() => import('@/features/reviews/pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const NotificationsPage = lazy(() => import('@/features/notifications/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const CustomersPage = lazy(() => import('@/features/customers/pages/CustomersPage').then((m) => ({ default: m.CustomersPage })));
const BannersPage = lazy(() => import('@/features/banners/pages/BannersPage').then((m) => ({ default: m.BannersPage })));
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));

const AuthFallback = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }} role="status">
    <span>Đang tải...</span>
  </div>
);

export const router = createBrowserRouter([
  {
    path: '/login',
    element: (
      <Suspense fallback={<AuthFallback />}>
        <LoginPage />
      </Suspense>
    ),
  },
  {
    path: '/forgot',
    element: (
      <Suspense fallback={<AuthFallback />}>
        <ForgotPage />
      </Suspense>
    ),
  },
  {
    path: '/',
    element: <AdminRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/admin" replace />,
          },
          {
            path: 'admin',
            element: <DashboardPage />,
          },
          {
            path: 'admin/orders',
            element: <OrdersPage />,
          },
          {
            path: 'admin/packages',
            element: <PackagesPage />,
          },
          {
            path: 'admin/products',
            element: <ProductsPage />,
          },
          {
            path: 'admin/categories',
            element: <CategoriesPage />,
          },
          {
            path: 'admin/customers',
            element: <CustomersPage />,
          },
          {
            path: 'admin/staffs',
            element: <StaffsPage />,
          },
          {
            path: 'admin/reviews',
            element: <ReviewsPage />,
          },
          {
            path: 'admin/notifications',
            element: <NotificationsPage />,
          },
          {
            path: 'admin/vouchers',
            element: <VouchersPage />,
          },
          {
            path: 'admin/banners',
            element: <BannersPage />,
          },
          {
            path: 'admin/settings',
            element: <SettingsPage />,
          },
        ],
      },
    ],
  },
]);
