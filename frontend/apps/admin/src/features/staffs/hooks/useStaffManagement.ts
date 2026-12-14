import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@thunderfood/api';
import { staffsApi } from '../api/staffsApi';
import type { CreateStaffPayload, StaffAccount } from '../types';

export function useStaffManagement() {
  const queryClient = useQueryClient();

  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<StaffAccount | null>(null);
  const [roleTarget, setRoleTarget] = useState<StaffAccount | null>(null);
  const [selectedRole, setSelectedRole] = useState<'STAFF' | 'ADMIN'>('STAFF');

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const {
    data: staffs = [],
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<StaffAccount[]>({
    queryKey: ['admin-staffs'],
    queryFn: staffsApi.getAllStaffs,
    staleTime: 15 * 1000,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateStaffPayload) => staffsApi.createStaff(payload),
    onSuccess: (newStaff) => {
      queryClient.invalidateQueries({ queryKey: ['admin-staffs'] });
      setIsModalOpen(false);
      showToast(`Đã tạo tài khoản nhân viên “${newStaff.fullName}” (${newStaff.email}) thành công!`);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể tạo tài khoản nhân viên'), 'error');
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'ACTIVE' | 'LOCKED' }) =>
      staffsApi.updateStaffStatus(id, status),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-staffs'] });
      showToast(
        `Đã ${variables.status === 'LOCKED' ? 'tạm khóa' : 'kích hoạt lại'} tài khoản nhân viên thành công!`
      );
      setStatusTarget(null);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể cập nhật trạng thái nhân viên'), 'error');
    },
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, role }: { id: number; role: 'STAFF' | 'ADMIN' }) =>
      staffsApi.updateStaffRole(id, role),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin-staffs'] });
      showToast(`Đã phân quyền vai trò nhân sự thành ${variables.role} thành công!`);
      setRoleTarget(null);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể cập nhật vai trò nhân viên'), 'error');
    },
  });

  const filteredStaffs = useMemo(() => {
    return staffs.filter((s) => {
      if (statusFilter !== 'ALL') {
        const isTargetActive = statusFilter === 'ACTIVE';
        const isCurrentActive = s.status === 'ACTIVE';
        if (isTargetActive !== isCurrentActive) {
          return false;
        }
      }
      if (!keyword.trim()) return true;
      const q = keyword.trim().toLowerCase();
      const phoneNoSpace = (s.phone || '').replace(/\s+/g, '');
      const qNoSpace = q.replace(/\s+/g, '');

      return (
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        phoneNoSpace.includes(qNoSpace)
      );
    });
  }, [staffs, keyword, statusFilter]);

  const activeCount = useMemo(() => staffs.filter((s) => s.status === 'ACTIVE').length, [staffs]);

  const handleOpenStatusModal = (staff: StaffAccount) => {
    setStatusTarget(staff);
  };

  const handleConfirmStatus = () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    statusMutation.mutate({ id: statusTarget.id, status: nextStatus });
  };

  const handleOpenRoleModal = (staff: StaffAccount) => {
    setRoleTarget(staff);
    setSelectedRole(staff.role === 'ADMIN' ? 'ADMIN' : 'STAFF');
  };

  const handleConfirmRole = () => {
    if (!roleTarget) return;
    roleMutation.mutate({ id: roleTarget.id, role: selectedRole });
  };

  return {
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
    isCreating: createMutation.isPending,
    isUpdatingStatus: statusMutation.isPending,
    isUpdatingRole: roleMutation.isPending,
    createStaff: (payload: CreateStaffPayload) => createMutation.mutate(payload),
    handleOpenStatusModal,
    handleConfirmStatus,
    handleOpenRoleModal,
    handleConfirmRole,
  };
}
