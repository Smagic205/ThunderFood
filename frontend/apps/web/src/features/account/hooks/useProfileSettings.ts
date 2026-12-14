import React, { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/app/store/authStore';
import { useToastStore } from '@/shared/stores/toastStore';
import { userApi } from '@/shared/api/userApi';

const PHONE_REGEX =
  /^(0|\+84)(\s|\.)?((3[2-9])|(5[689])|(7[06-9])|(8[1-689])|(9[0-46-9]))(\d)(\s|\.)?(\d{3})(\s|\.)?(\d{3})$/;
const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*[@#$%^&+=!_]).{8,64}$/;

export const calculatePasswordStrength = (pw: string): number => {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
};

export function useProfileSettings() {
  const { user, updateUser } = useAuthStore();
  const { showToast } = useToastStore();

  const [fullName, setFullName] = useState(user?.fullName || user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [profileErrors, setProfileErrors] = useState<{ name?: string; phone?: string }>({});

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPw, setIsChangingPw] = useState(false);
  const [pwErrors, setPwErrors] = useState<{ current?: string; new?: string; confirm?: string }>({});

  useEffect(() => {
    let active = true;
    setIsLoadingProfile(true);
    userApi
      .getProfile()
      .then((profile) => {
        if (!active) return;
        updateUser({
          id: Number(profile.id),
          fullName: profile.fullName,
          name: profile.fullName,
          email: profile.email,
          phone: profile.phone || '',
          avatarUrl: profile.avatarUrl,
          role: profile.role as 'CUSTOMER' | 'ADMIN' | 'STAFF' | 'SHIPPER',
          authProvider: profile.authProvider as 'LOCAL' | 'GOOGLE',
          status: profile.status as 'ACTIVE' | 'LOCKED',
          createdAt: profile.createdAt || undefined,
          updatedAt: profile.updatedAt || undefined,
        });
        setFullName(profile.fullName || '');
        setPhone(profile.phone || '');
      })
      .catch(() => {
        // Giữ dữ liệu từ store nếu lỗi mạng
      })
      .finally(() => {
        if (active) setIsLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, [updateUser]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      showToast('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP, GIF)', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('Kích thước ảnh tối đa là 5MB', 'error');
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const updated = await userApi.uploadAvatar(file);
      updateUser({
        avatarUrl: updated.avatarUrl,
        fullName: updated.fullName,
        phone: updated.phone || '',
      });
      showToast('Đã cập nhật ảnh đại diện thành công');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Tải ảnh đại diện thất bại';
      showToast(msg, 'error');
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) {
        avatarInputRef.current.value = '';
      }
    }
  };

  const handleRemoveAvatar = async () => {
    setIsUploadingAvatar(true);
    try {
      await userApi.updateProfile({
        fullName: fullName.trim() || user?.fullName || '',
        phone: phone.trim() || user?.phone || '',
        avatarUrl: null,
      });
      updateUser({ avatarUrl: null });
      showToast('Đã gỡ ảnh đại diện');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gỡ ảnh thất bại';
      showToast(msg, 'error');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; phone?: string } = {};

    const trimmedName = fullName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      errors.name = 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự)';
    }

    const trimmedPhone = phone.trim();
    if (!trimmedPhone) {
      errors.phone = 'Số điện thoại không được để trống';
    } else if (!PHONE_REGEX.test(trimmedPhone)) {
      errors.phone = 'Số điện thoại chưa hợp lệ (Ví dụ: 0912345678)';
    }

    setProfileErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsSavingProfile(true);
    try {
      const updated = await userApi.updateProfile({
        fullName: trimmedName,
        phone: trimmedPhone,
        avatarUrl: user?.avatarUrl || undefined,
      });
      updateUser({
        fullName: updated.fullName,
        name: updated.fullName,
        phone: updated.phone || '',
        avatarUrl: updated.avatarUrl,
        updatedAt: updated.updatedAt || new Date().toISOString(),
      });
      showToast('Đã lưu thông tin cá nhân');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lưu thất bại, thử lại sau';
      showToast(msg, 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { current?: string; new?: string; confirm?: string } = {};

    if (!currentPassword) {
      errors.current = 'Vui lòng nhập mật khẩu hiện tại';
    }

    if (!newPassword || !PASSWORD_PATTERN.test(newPassword)) {
      errors.new =
        'Mật khẩu mới phải từ 8-64 ký tự, gồm ít nhất 1 chữ hoa và 1 ký tự đặc biệt (@#$%^&+=!_)';
    }

    if (newPassword !== confirmPassword) {
      errors.confirm = 'Mật khẩu nhập lại chưa khớp';
    }

    setPwErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setIsChangingPw(true);
    try {
      await userApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwErrors({});
      showToast('Đã cập nhật mật khẩu thành công');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Đổi mật khẩu thất bại, vui lòng thử lại';
      if (msg.toLowerCase().includes('hiện tại')) {
        setPwErrors({ current: msg });
      }
      showToast(msg, 'error');
    } finally {
      setIsChangingPw(false);
    }
  };

  return {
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
  };
}
