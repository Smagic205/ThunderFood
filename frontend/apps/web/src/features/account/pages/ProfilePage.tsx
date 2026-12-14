import React from 'react';
import { ExternalLink, Heart, MapPin, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useProfileSettings } from '../hooks/useProfileSettings';
import { PersonalInfoCard } from '../components/PersonalInfoCard';
import { ChangePasswordCard } from '../components/ChangePasswordCard';

export const ProfilePage = () => {
  const {
    user,
    fullName,
    setFullName,
    phone,
    setPhone,
    isSavingProfile,
    isLoadingProfile,
    isUploadingAvatar,
    avatarInputRef,
    profileErrors,
    setProfileErrors,
    handleAvatarChange,
    handleRemoveAvatar,
    handleProfileSubmit,
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isChangingPw,
    pwErrors,
    setPwErrors,
    handleChangePassword,
  } = useProfileSettings();

  if (!user) return null;

  return (
    <div className="stack" style={{ '--gap': '24px' } as React.CSSProperties}>
      <div className="page-h" style={{ marginBottom: 4 }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>Hồ sơ của tôi</h1>
          <p className="muted" style={{ fontSize: '14.5px', marginTop: 4 }}>
            Quản lý thông tin cá nhân, phương thức xác thực và bảo mật tài khoản.
          </p>
        </div>
      </div>

      <PersonalInfoCard
        user={user}
        fullName={fullName}
        phone={phone}
        isLoadingProfile={isLoadingProfile}
        isSavingProfile={isSavingProfile}
        isUploadingAvatar={isUploadingAvatar}
        avatarInputRef={avatarInputRef}
        profileErrors={profileErrors}
        onFullNameChange={(value) => {
          setFullName(value);
          if (profileErrors.name) setProfileErrors((prev) => ({ ...prev, name: undefined }));
        }}
        onPhoneChange={(value) => {
          setPhone(value);
          if (profileErrors.phone) setProfileErrors((prev) => ({ ...prev, phone: undefined }));
        }}
        onAvatarChange={handleAvatarChange}
        onRemoveAvatar={handleRemoveAvatar}
        onSubmit={handleProfileSubmit}
      />

      <ChangePasswordCard
        authProvider={user.authProvider}
        currentPassword={currentPassword}
        newPassword={newPassword}
        confirmPassword={confirmPassword}
        isChangingPw={isChangingPw}
        pwErrors={pwErrors}
        onCurrentPasswordChange={(value) => {
          setCurrentPassword(value);
          if (pwErrors.current) setPwErrors((prev) => ({ ...prev, current: undefined }));
        }}
        onNewPasswordChange={(value) => {
          setNewPassword(value);
          if (pwErrors.new) setPwErrors((prev) => ({ ...prev, new: undefined }));
        }}
        onConfirmPasswordChange={(value) => {
          setConfirmPassword(value);
          if (pwErrors.confirm) setPwErrors((prev) => ({ ...prev, confirm: undefined }));
        }}
        onSubmit={handleChangePassword}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to="/account/orders"
          className="card card-p hover:border-[var(--ink-3)] transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[12px] bg-[var(--volt-soft)] text-[#A56200] dark:text-[#FFC552] flex items-center justify-center shrink-0">
              <ShoppingBag size={20} />
            </span>
            <div>
              <b className="block text-[var(--ink)] group-hover:text-[#A56200] dark:group-hover:text-[#FFC552] transition-colors">
                Đơn hàng của tôi
              </b>
              <span className="text-xs text-[var(--ink-3)]">Theo dõi lịch sử đơn</span>
            </div>
          </div>
          <ExternalLink size={16} className="text-[var(--ink-3)] group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/account/addresses"
          className="card card-p hover:border-[var(--ink-3)] transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[12px] bg-[var(--surface-2)] text-[var(--c-blue)] flex items-center justify-center shrink-0">
              <MapPin size={20} />
            </span>
            <div>
              <b className="block text-[var(--ink)] group-hover:text-[var(--c-blue)] transition-colors">
                Sổ địa chỉ
              </b>
              <span className="text-xs text-[var(--ink-3)]">Quản lý nơi giao hàng</span>
            </div>
          </div>
          <ExternalLink size={16} className="text-[var(--ink-3)] group-hover:translate-x-0.5 transition-transform" />
        </Link>

        <Link
          to="/account/wishlist"
          className="card card-p hover:border-[var(--ink-3)] transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-[12px] bg-red-100 dark:bg-red-950/40 text-[var(--c-red)] flex items-center justify-center shrink-0">
              <Heart size={20} />
            </span>
            <div>
              <b className="block text-[var(--ink)] group-hover:text-[var(--c-red)] transition-colors">
                Món yêu thích
              </b>
              <span className="text-xs text-[var(--ink-3)]">Danh sách đã lưu</span>
            </div>
          </div>
          <ExternalLink size={16} className="text-[var(--ink-3)] group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
};
