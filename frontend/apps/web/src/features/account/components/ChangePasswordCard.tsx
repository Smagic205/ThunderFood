import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { calculatePasswordStrength } from '../hooks/useProfileSettings';

interface ChangePasswordCardProps {
  authProvider?: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  isChangingPw: boolean;
  pwErrors: { current?: string; new?: string; confirm?: string };
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const STRENGTH_LABELS = ['', 'Yếu (Cần ít nhất 8 ký tự)', 'Trung bình', 'Khá tốt', 'Mạnh & An toàn'];

export const ChangePasswordCard: React.FC<ChangePasswordCardProps> = ({
  authProvider,
  currentPassword,
  newPassword,
  confirmPassword,
  isChangingPw,
  pwErrors,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
  onSubmit,
}) => {
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  const strength = calculatePasswordStrength(newPassword);

  return (
    <div className="card card-p">
      <div className="card-h">
        <div className="flex items-center gap-2">
          <KeyRound size={20} className="text-[#A56200] dark:text-[#FFC552]" />
          <h3>Đổi mật khẩu</h3>
        </div>
      </div>

      {authProvider === 'GOOGLE' ? (
        <div className="p-4 rounded-[16px] bg-[var(--surface-2)] flex items-start gap-3 text-sm">
          <ShieldCheck size={20} className="text-[#0F7F59] dark:text-[#52D9A3] shrink-0 mt-0.5" />
          <div>
            <b className="block text-[var(--ink)] mb-1">Đăng nhập bằng tài khoản Google</b>
            <p className="text-[var(--ink-2)]">
              Tài khoản của bạn được liên kết trực tiếp qua Google OAuth an toàn. Bạn không cần đổi hay thiết lập mật khẩu cục bộ trên ThunderFood.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="form-grid" style={{ maxWidth: 480 }} noValidate>
          <label className={`field ${pwErrors.current ? 'err' : ''}`}>
            <span>
              Mật khẩu hiện tại <b className="text-[var(--c-red)]">*</b>
            </span>
            <div className="input-ic">
              <input
                className="input"
                type={showCurrentPw ? 'text' : 'password'}
                name="currentPassword"
                autoComplete="current-password"
                placeholder="Nhập mật khẩu đang dùng"
                value={currentPassword}
                onChange={(e) => onCurrentPasswordChange(e.target.value)}
              />
              <button
                type="button"
                className="peek ibtn"
                onClick={() => setShowCurrentPw(!showCurrentPw)}
                aria-label={showCurrentPw ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
              >
                {showCurrentPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {pwErrors.current && <span className="errmsg">{pwErrors.current}</span>}
          </label>

          <label className={`field ${pwErrors.new ? 'err' : ''}`}>
            <span>
              Mật khẩu mới <b className="text-[var(--c-red)]">*</b>
            </span>
            <div className="input-ic">
              <input
                className="input"
                type={showNewPw ? 'text' : 'password'}
                name="newPassword"
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự chữ, số & ký hiệu"
                value={newPassword}
                onChange={(e) => onNewPasswordChange(e.target.value)}
              />
              <button
                type="button"
                className="peek ibtn"
                onClick={() => setShowNewPw(!showNewPw)}
                aria-label={showNewPw ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
              >
                {showNewPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="strength" data-s={strength} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </div>
            {newPassword && (
              <small className="faint" style={{ display: 'block', marginTop: 6, fontSize: '12.5px' }}>
                Độ mạnh: <b className="text-[var(--ink)]">{STRENGTH_LABELS[strength]}</b>
              </small>
            )}
            {pwErrors.new && <span className="errmsg">{pwErrors.new}</span>}
          </label>

          <label className={`field ${pwErrors.confirm ? 'err' : ''}`}>
            <span>
              Nhập lại mật khẩu mới <b className="text-[var(--c-red)]">*</b>
            </span>
            <div className="input-ic">
              <input
                className="input"
                type={showConfirmPw ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Nhập lại chính xác mật khẩu mới"
                value={confirmPassword}
                onChange={(e) => onConfirmPasswordChange(e.target.value)}
              />
              <button
                type="button"
                className="peek ibtn"
                onClick={() => setShowConfirmPw(!showConfirmPw)}
                aria-label={showConfirmPw ? 'Ẩn mật khẩu' : 'Xem mật khẩu'}
              >
                {showConfirmPw ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {pwErrors.confirm && <span className="errmsg">{pwErrors.confirm}</span>}
          </label>

          <div>
            <button type="submit" className="btn btn-dark" disabled={isChangingPw}>
              {isChangingPw ? 'Đang cập nhật…' : 'Cập nhật mật khẩu'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
