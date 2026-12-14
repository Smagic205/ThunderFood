import React from 'react';
import { Calendar, Loader2, Trash2, Upload, User as UserIcon } from 'lucide-react';
import type { User } from '@/app/store/authStore';

interface PersonalInfoCardProps {
  user: User;
  fullName: string;
  phone: string;
  isLoadingProfile: boolean;
  isSavingProfile: boolean;
  isUploadingAvatar: boolean;
  avatarInputRef: React.RefObject<HTMLInputElement>;
  profileErrors: { name?: string; phone?: string };
  onFullNameChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onAvatarChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveAvatar: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const getInitials = (name?: string) => {
  if (!name) return 'TF';
  const parts = name.trim().split(' ');
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const formatJoinDate = (dateStr?: string) => {
  if (!dateStr) return '15/10/2026';
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString('vi-VN');
  } catch {
    return '15/10/2026';
  }
};

export const PersonalInfoCard: React.FC<PersonalInfoCardProps> = ({
  user,
  fullName,
  phone,
  isLoadingProfile,
  isSavingProfile,
  isUploadingAvatar,
  avatarInputRef,
  profileErrors,
  onFullNameChange,
  onPhoneChange,
  onAvatarChange,
  onRemoveAvatar,
  onSubmit,
}) => {
  return (
    <div className="card card-p">
      <div className="card-h">
        <div className="flex items-center gap-2">
          <UserIcon size={20} className="text-[#A56200] dark:text-[#FFC552]" />
          <h3>Thông tin cá nhân</h3>
        </div>
        <div className="flex items-center gap-2">
          {isLoadingProfile && (
            <span className="flex items-center gap-1 faint" style={{ fontSize: '13px' }}>
              <Loader2 size={14} className="animate-spin" />
              Đang đồng bộ...
            </span>
          )}
          <span className="pill ok nodot">
            {user.status === 'LOCKED' ? 'Tạm khóa' : 'Đang hoạt động'}
          </span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="form-grid" noValidate>
        <div className="row wrap" style={{ gap: 20, alignItems: 'center' }}>
          <span
            className="avatar lg overflow-hidden shadow-sm shrink-0"
            id="av"
            style={{ width: 72, height: 72, fontSize: 26, position: 'relative' }}
          >
            {isUploadingAvatar && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  zIndex: 2,
                }}
              >
                <Loader2 className="animate-spin" size={24} />
              </div>
            )}
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              getInitials(user.name || user.fullName)
            )}
          </span>

          <div>
            <div className="row wrap" style={{ gap: 10 }}>
              <label
                className={`btn btn-ghost btn-sm ${
                  isUploadingAvatar ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                {isUploadingAvatar ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                <span>{isUploadingAvatar ? 'Đang tải lên...' : 'Đổi ảnh đại diện'}</span>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp, image/gif"
                  hidden
                  disabled={isUploadingAvatar}
                  onChange={onAvatarChange}
                />
              </label>

              {user.avatarUrl && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={isUploadingAvatar}
                  onClick={onRemoveAvatar}
                >
                  <Trash2 size={16} />
                  <span>Gỡ ảnh</span>
                </button>
              )}
            </div>
            <div className="faint" style={{ fontSize: '12.5px', marginTop: 8 }}>
              Định dạng JPG, PNG, WebP hoặc GIF. Kích thước tối đa 5MB.
            </div>
          </div>
        </div>

        <hr className="divider my-1" />

        <div className="grid2">
          <label className={`field ${profileErrors.name ? 'err' : ''}`}>
            <span>
              Họ và tên <b className="text-[var(--c-red)]">*</b>
            </span>
            <input
              className="input"
              name="name"
              value={fullName}
              onChange={(e) => onFullNameChange(e.target.value)}
              autoComplete="name"
              placeholder="Nhập họ và tên đầy đủ"
            />
            {profileErrors.name && <span className="errmsg">{profileErrors.name}</span>}
          </label>

          <label className={`field ${profileErrors.phone ? 'err' : ''}`}>
            <span>Số điện thoại</span>
            <input
              className="input"
              name="phone"
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              autoComplete="tel"
              placeholder="Ví dụ: 0912345678"
            />
            {profileErrors.phone && <span className="errmsg">{profileErrors.phone}</span>}
          </label>
        </div>

        <label className="field">
          <span>Địa chỉ Email</span>
          <input
            className="input"
            type="email"
            value={user.email}
            disabled
            aria-describedby="em-h"
            autoComplete="email"
          />
          <small id="em-h">
            Email dùng làm tài khoản định danh để đăng nhập và bảo mật nên không thể thay đổi.
          </small>
        </label>

        <div className="p-4 rounded-[16px] bg-[var(--surface-2)] grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-[var(--ink-3)] block mb-1">Mã khách hàng</span>
            <b className="font-mono text-[var(--ink)]">
              #CUST-{String(user.id || 1).padStart(5, '0')}
            </b>
          </div>
          <div>
            <span className="text-[var(--ink-3)] block mb-1">Phương thức xác thực</span>
            <span className="pill ok nodot py-0.5 px-2 text-[11px]">
              {user.authProvider === 'GOOGLE' ? 'Google OAuth' : 'Tài khoản Local'}
            </span>
          </div>
          <div>
            <span className="text-[var(--ink-3)] block mb-1">Vai trò hệ thống</span>
            <span className="pill s-CONFIRMED nodot py-0.5 px-2 text-[11px]">{user.role}</span>
          </div>
          <div>
            <span className="text-[var(--ink-3)] block mb-1">Ngày tham gia</span>
            <span className="font-medium text-[var(--ink)] flex items-center gap-1">
              <Calendar size={13} className="text-[var(--ink-3)]" />
              {formatJoinDate(user.createdAt)}
            </span>
          </div>
        </div>

        <div>
          <button
            type="submit"
            className="btn btn-dark"
            disabled={isSavingProfile || isLoadingProfile}
          >
            {isSavingProfile && <Loader2 size={16} className="animate-spin" />}
            {isSavingProfile ? 'Đang lưu…' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </div>
  );
};
