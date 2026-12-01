import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { AdminHeader } from './AdminHeader';
import { ScrollToTop } from '../ScrollToTop';
import { ErrorBoundary } from '../ui/ErrorBoundary';

export const AdminLayout = () => {
  return (
    <>
      <ScrollToTop />
      <a className="skip" href="#view">Bỏ qua tới nội dung</a>
      <div className="adm">
        <Sidebar />
        <div className="adm-main">
          <AdminHeader />
          <main id="view" className="adm-body" tabIndex={-1}>
            <ErrorBoundary>
              <Suspense fallback={<div style={{ padding: '32px', textAlign: 'center' }} role="status">Đang tải trang...</div>}>
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
      <div className="scrim" data-act="side-close"></div>
    </>
  );
};
