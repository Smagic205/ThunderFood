import { NavLink } from 'react-router-dom';
import { Home, Utensils, ShoppingBag, Receipt, User } from 'lucide-react';
import { useCartStore } from '@/shared/stores/cartStore';

const navClass = ({ isActive }: { isActive: boolean }) => (isActive ? 'on' : '');

export function BottomNav() {
  const totalQuantity = useCartStore((state) => state.totalQuantity);

  return (
    <nav className="bnav" aria-label="Điều hướng nhanh">
      <NavLink to="/" end className={navClass}>
        <Home size={22} className="ic" />
        <span>Trang chủ</span>
      </NavLink>
      <NavLink to="/menu" className={navClass}>
        <Utensils size={22} className="ic" />
        <span>Thực đơn</span>
      </NavLink>
      <NavLink to="/cart" className={navClass}>
        <ShoppingBag size={22} className="ic" />
        <span>Giỏ hàng</span>
        {totalQuantity > 0 && (
          <span className="badge" data-cart-badge>
            {totalQuantity > 99 ? '99+' : totalQuantity}
          </span>
        )}
      </NavLink>
      <NavLink to="/account/orders" className={navClass}>
        <Receipt size={22} className="ic" />
        <span>Đơn hàng</span>
      </NavLink>
      <NavLink to="/account/profile" className={navClass}>
        <User size={22} className="ic" />
        <span>Tài khoản</span>
      </NavLink>
    </nav>
  );
}
