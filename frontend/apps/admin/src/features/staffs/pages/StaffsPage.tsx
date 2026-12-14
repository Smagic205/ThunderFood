import React from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Loader2,
  Lock,
  Mail,
  Phone,
  Plus,
  Search,
  Shield,
  Unlock,
  UserCheck,
  Zap,
} from 'lucide-react';
import { getErrorMessage } from '@thunderfood/api';
import { CreateStaffModal } from '../components/CreateStaffModal';
import { StaffStatusModal } from '../components/StaffStatusModal';
import { StaffRoleModal } from '../components/StaffRoleModal';
import { useStaffManagement } from '../hooks/useStaffManagement';

const getInitials = (name?: string) => {
  if (!name) return 'NV';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export const StaffsPage: React.FC = () => {
  const {
    staffs,
    filteredStaffs,
    activeCount,
    isLoading,
    isError,
    error,
    refetch,
    keyword,
    setKeyword,
    statusFilter,
    setStatusFilter,
    toast,
    isModalOpen,
    setIsModalOpen,
    statusTarget,
    setStatusTarget,
    roleTarget,
    setRoleTarget,
    selectedRole,
    setSelectedRole,
    isCreating,
    isUpdatingStatus,
    isUpdatingRole,
    createStaff,
    handleOpenStatusModal,
    handleConfirmStatus,
    handleOpenRoleModal,
    handleConfirmRole,
  } = useStaffManagement();

  return (
    <>
      {toast && (
        <div
          className="card card-p"
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 9999,
            backgroundColor: toast.type === 'success' ? '#064e3b' : '#7f1d1d',
            border: `1px solid ${toast.type === 'success' ? '#10b981' : '#ef4444'}`,
            color: '#fff',
            boxShadow: '0 10px 25px rgba(0,0,0,0.4)',
            maxWidth: '400px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <div style={{ fontSize: '14px', lineHeight: 1.4 }}>{toast.message}</div>
        </div>
      )}

      <div className="ah" style={{ marginBottom: '20px' }}>
        <div>
          <h2>Quản lý nhân viên</h2>
          <p>Quản lý tài khoản nhân viên vận hành, shipper, phân quyền và trạng thái làm việc</p>
        </div>
        <div className="row wrap" style={{ gap: '10px' }}>
          <button className="btn btn-primary" onClick={() => setIsModalOpen(true)}>
            <Plus size={18} />
            <span>Thêm nhân viên</span>
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '20px',
        }}
      >
        <div className="card card-p" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(59, 130, 246, 0.15)',
              color: 'var(--c-blue, #60a5fa)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Shield size={22} />
          </div>
          <div>
            <span className="muted" style={{ fontSize: '13px' }}>
              Tổng số nhân viên
            </span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{staffs.length}</div>
          </div>
        </div>

        <div className="card card-p" style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserCheck size={22} />
          </div>
          <div>
            <span className="muted" style={{ fontSize: '13px' }}>
              Đang làm việc
            </span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{activeCount}</div>
          </div>
        </div>
      </div>

      <div className="card panel-t">
        <div
          className="filters-bar"
          style={{
            padding: '16px',
            display: 'flex',
            gap: '12px',
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <div className="input-ic" style={{ flex: '1', minWidth: '260px' }}>
            <div className="ic-prefix">
              <Search size={18} />
            </div>
            <input
              className="input"
              type="search"
              placeholder="Tìm theo tên, email, số điện thoại..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>

          <select
            className="input"
            style={{ width: 'auto', minWidth: '170px', backgroundColor: '#1e2238', color: '#fff' }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')}
          >
            <option value="ALL" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
              Tất cả trạng thái
            </option>
            <option value="ACTIVE" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
              Đang hoạt động
            </option>
            <option value="INACTIVE" style={{ backgroundColor: '#1e2238', color: '#fff' }}>
              Tạm khóa / Nghỉ việc
            </option>
          </select>

          <span className="muted" style={{ fontSize: '13px', marginLeft: 'auto' }}>
            {filteredStaffs.length} nhân viên
          </span>
        </div>

        <div className="tbl-wrap">
          <table className="tbl">
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Email</th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th style={{ textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        padding: '60px',
                        gap: '10px',
                      }}
                    >
                      <Loader2 size={24} className="animate-spin text-muted" />
                      <span className="muted">Đang tải danh sách nhân viên...</span>
                    </div>
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td colSpan={7}>
                    <div className="empty" style={{ padding: '40px' }}>
                      <AlertCircle size={32} style={{ color: 'var(--c-red)', marginBottom: '8px' }} />
                      <h3>Lỗi khi tải dữ liệu</h3>
                      <p className="muted">{getErrorMessage(error, 'Không thể kết nối đến máy chủ.')}</p>
                      <button
                        className="btn btn-soft btn-sm"
                        style={{ marginTop: '12px' }}
                        onClick={() => refetch()}
                      >
                        Thử lại
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredStaffs.length > 0 ? (
                filteredStaffs.map((staff) => (
                  <tr key={staff.id}>
                    <td className="td-main">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {staff.avatarUrl ? (
                          <img
                            src={staff.avatarUrl}
                            alt={staff.fullName}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              background: 'rgba(59, 130, 246, 0.15)',
                              color: 'var(--c-blue, #60a5fa)',
                              fontWeight: 700,
                              fontSize: '13px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {getInitials(staff.fullName)}
                          </div>
                        )}
                        <div>
                          <b style={{ fontSize: '14.5px', color: '#fff' }}>{staff.fullName}</b>
                          <small className="muted" style={{ display: 'block', fontSize: '12px' }}>
                            ID: #{staff.id}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td data-label="Email">
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Mail size={14} className="text-muted" />
                        <span>{staff.email}</span>
                      </div>
                    </td>

                    <td data-label="Số điện thoại">
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Phone size={14} className="text-muted" />
                        <a className="tlink" href={`tel:${staff.phone}`}>
                          {staff.phone || '—'}
                        </a>
                      </div>
                    </td>

                    <td data-label="Vai trò">
                      <span
                        style={{
                          background:
                            staff.role === 'ADMIN'
                              ? 'rgba(239, 68, 68, 0.15)'
                              : 'rgba(59, 130, 246, 0.15)',
                          color: staff.role === 'ADMIN' ? '#f87171' : '#60a5fa',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {staff.role === 'ADMIN' ? <Zap size={12} /> : <Shield size={12} />}
                        {staff.role || 'STAFF'}
                      </span>
                    </td>

                    <td data-label="Trạng thái">
                      <span
                        style={{
                          background:
                            staff.status === 'ACTIVE'
                              ? 'rgba(16, 185, 129, 0.12)'
                              : 'rgba(239, 68, 68, 0.12)',
                          color: staff.status === 'ACTIVE' ? '#34d399' : '#f87171',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: 500,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        {staff.status === 'ACTIVE' ? <UserCheck size={12} /> : <Lock size={12} />}
                        {staff.status === 'ACTIVE' ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                    </td>

                    <td data-label="Ngày tạo">
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Calendar size={13} className="text-muted" />
                        <small className="muted">
                          {staff.createdAt ? new Date(staff.createdAt).toLocaleDateString('vi-VN') : '—'}
                        </small>
                      </div>
                    </td>

                    <td data-label="Thao tác" style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => handleOpenRoleModal(staff)}
                          title="Phân quyền nội bộ (STAFF / ADMIN)"
                          style={{ padding: '6px 10px', fontSize: '12px' }}
                        >
                          <Shield size={13} />
                          <span style={{ marginLeft: '4px' }}>Vai trò</span>
                        </button>

                        <button
                          type="button"
                          className={
                            staff.status === 'ACTIVE' ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm'
                          }
                          onClick={() => handleOpenStatusModal(staff)}
                          title={staff.status === 'ACTIVE' ? 'Tạm khóa nhân viên' : 'Kích hoạt lại'}
                          style={{
                            padding: '6px 10px',
                            fontSize: '12px',
                            color: staff.status === 'ACTIVE' ? '#f87171' : '#fff',
                            borderColor:
                              staff.status === 'ACTIVE' ? 'rgba(239, 68, 68, 0.3)' : undefined,
                          }}
                        >
                          {staff.status === 'ACTIVE' ? <Lock size={13} /> : <Unlock size={13} />}
                          <span style={{ marginLeft: '4px' }}>
                            {staff.status === 'ACTIVE' ? 'Khóa' : 'Mở'}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7}>
                    <div className="empty" style={{ padding: '40px' }}>
                      <h3>Không tìm thấy nhân viên</h3>
                      <p className="muted">
                        {keyword.trim()
                          ? `Không có nhân viên nào phù hợp với từ khóa “${keyword}”.`
                          : 'Hệ thống chưa có nhân viên nào được tạo.'}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateStaffModal
        isOpen={isModalOpen}
        isSubmitting={isCreating}
        onClose={() => setIsModalOpen(false)}
        onSubmit={createStaff}
      />

      <StaffStatusModal
        staff={statusTarget}
        isSubmitting={isUpdatingStatus}
        onClose={() => setStatusTarget(null)}
        onConfirm={handleConfirmStatus}
      />

      <StaffRoleModal
        staff={roleTarget}
        selectedRole={selectedRole}
        isSubmitting={isUpdatingRole}
        onSelectRole={setSelectedRole}
        onClose={() => setRoleTarget(null)}
        onConfirm={handleConfirmRole}
      />
    </>
  );
};
