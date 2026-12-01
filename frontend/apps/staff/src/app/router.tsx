import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { StaffLayout } from '@/shared/components/layout/StaffLayout';

const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const ForgotPage = lazy(() => import('@/features/auth/pages/ForgotPage').then((m) => ({ default: m.ForgotPage })));
const OrdersPage = lazy(() => import('@/features/orders/pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const PackagesPage = lazy(() => import('@/features/packages/pages/PackagesPage').then((m) => ({ default: m.PackagesPage })));
const MyPackagePage = lazy(() => import('@/features/packages/pages/MyPackagePage').then((m) => ({ default: m.MyPackagePage })));
const ReviewsPage = lazy(() => import('@/features/reviews/pages/ReviewsPage').then((m) => ({ default: m.ReviewsPage })));
const NotificationsPage = lazy(() => import('@/features/notifications/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));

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
    path: '/register',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/',
    element: <StaffLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/orders" replace />,
      },
      {
        path: 'orders',
        element: <OrdersPage />,
      },
      {
        path: 'packages',
        element: <PackagesPage />,
      },
      {
        path: 'my-package',
        element: <MyPackagePage />,
      },
      {
        path: 'reviews',
        element: <ReviewsPage />,
      },
      {
        path: 'notifications',
        element: <NotificationsPage />,
      },
    ],
  },
]);
