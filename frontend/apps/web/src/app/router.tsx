import { lazy } from 'react';
import { UserLayout } from '@/shared/components/layout/UserLayout';
import { AuthLayout } from '@/shared/components/layout/AuthLayout';
import { RoleRoute } from '@/shared/components/layout/RoleRoute';
import { createBrowserRouter, Navigate } from 'react-router-dom';

// Nạp động các trang chính theo cấu trúc Feature-based (Code-splitting & Lazy loading)
const HomePage = lazy(() => import('@/features/home/pages/HomePage').then((m) => ({ default: m.HomePage })));
const MenuPage = lazy(() => import('@/features/catalog/pages/MenuPage').then((m) => ({ default: m.MenuPage })));
const ProductDetailPage = lazy(() => import('@/features/catalog/pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const CartPage = lazy(() => import('@/features/cart/pages/CartPage').then((m) => ({ default: m.CartPage })));
const CheckoutPage = lazy(() => import('@/features/checkout/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const VouchersPage = lazy(() => import('@/features/vouchers/pages/VouchersPage').then((m) => ({ default: m.VouchersPage })));
const SupportPage = lazy(() => import('@/features/support/pages/SupportPage').then((m) => ({ default: m.SupportPage })));
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPage = lazy(() => import('@/features/auth/pages/ForgotPage').then((m) => ({ default: m.ForgotPage })));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));

// Nạp động các trang tài khoản người dùng
const AccountLayout = lazy(() => import('@/features/account/pages/AccountLayout').then((m) => ({ default: m.AccountLayout })));
const AddressesPage = lazy(() => import('@/features/account/pages/AddressesPage').then((m) => ({ default: m.AddressesPage })));
const ProfilePage = lazy(() => import('@/features/account/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const OrdersPage = lazy(() => import('@/features/account/pages/OrdersPage').then((m) => ({ default: m.OrdersPage })));
const PaymentsPage = lazy(() => import('@/features/account/pages/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const WishlistPage = lazy(() => import('@/features/account/pages/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const NotificationsPage = lazy(() => import('@/features/account/pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));

export const router = createBrowserRouter([
  {
    path: '/',
    element: <UserLayout />,
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'menu',
        element: <MenuPage />,
      },
      {
        path: 'product/:slug',
        element: <ProductDetailPage />,
      },
      {
        path: 'vouchers',
        element: <VouchersPage />,
      },
      {
        path: 'support',
        element: <SupportPage />,
      },
      {
        element: <RoleRoute allowedRoles={['CUSTOMER']} />,
        children: [
          {
            path: 'cart',
            element: <CartPage />,
          },
          {
            path: 'checkout',
            element: <CheckoutPage />,
          },
          {
            path: 'account',
            element: <AccountLayout />,
            children: [
              {
                index: true,
                element: <Navigate to="profile" replace />,
              },
              {
                path: 'profile',
                element: <ProfilePage />,
              },
              {
                path: 'addresses',
                element: <AddressesPage />,
              },
              {
                path: 'orders',
                element: <OrdersPage />,
              },
              {
                path: 'payments',
                element: <PaymentsPage />,
              },
              {
                path: 'wishlist',
                element: <WishlistPage />,
              },
              {
                path: 'notifications',
                element: <NotificationsPage />,
              },
            ],
          },
        ]
      }
    ],
  },
  {
    element: <AuthLayout />,
    children: [
      {
        path: '/login',
        element: <LoginPage />,
      },
      {
        path: '/register',
        element: <RegisterPage />,
      },
      {
        path: '/forgot',
        element: <ForgotPage />,
      },
      {
        path: '/verify-email',
        element: <VerifyEmailPage />,
      }
    ]
  }
]);
