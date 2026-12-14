import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@thunderfood/api';
import { settingsApi } from '../api/settingsApi';
import type { ServiceWard, SystemSetting } from '../types';

export const formatSettingsCurrency = (val: number | string) => {
  const num = Number(val) || 0;
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
};

export function useAdminSettings() {
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<'SYSTEM' | 'WARDS'>('SYSTEM');
  const [formSettings, setFormSettings] = useState<Record<string, string>>({});

  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [wardKeyword, setWardKeyword] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [wardPage, setWardPage] = useState<number>(0);
  const [editingWard, setEditingWard] = useState<ServiceWard | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const {
    data: settingsData,
    isLoading: isLoadingSettings,
    isError: isSettingsError,
    refetch: refetchSettings,
  } = useQuery<SystemSetting[]>({
    queryKey: ['admin-settings'],
    queryFn: settingsApi.getAllSettings,
    staleTime: 60 * 1000,
  });

  useEffect(() => {
    if (!settingsData) return;
    const map: Record<string, string> = {};
    settingsData.forEach((setting) => {
      map[setting.key] = setting.value;
    });
    setFormSettings(map);
  }, [settingsData]);

  const {
    data: districts = [],
    isError: isDistrictsError,
    refetch: refetchDistricts,
  } = useQuery<string[]>({
    queryKey: ['admin-ward-districts'],
    queryFn: settingsApi.getDistricts,
    staleTime: 5 * 60 * 1000,
  });

  const {
    data: wardsData,
    isLoading: isLoadingWards,
    isError: isWardsError,
    refetch: refetchWards,
  } = useQuery({
    queryKey: [
      'admin-wards',
      { district: districtFilter, keyword: wardKeyword, active: activeFilter, page: wardPage },
    ],
    queryFn: () =>
      settingsApi.getWards({
        district: districtFilter,
        keyword: wardKeyword,
        isActive: activeFilter === 'ALL' ? undefined : activeFilter === 'ACTIVE',
        page: wardPage,
        size: 10,
      }),
    staleTime: 15 * 1000,
  });

  const saveSettingsMutation = useMutation({
    mutationFn: (settingsMap: Record<string, string>) => settingsApi.updateSettings(settingsMap),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      showToast('Cập nhật cấu hình hệ thống thành công!');
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể lưu cài đặt hệ thống'), 'error');
    },
  });

  const updateFeeMutation = useMutation({
    mutationFn: ({ id, fee }: { id: number; fee: number }) => settingsApi.updateShippingFee(id, fee),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-wards'] });
      showToast(`Đã cập nhật phí ship cho phường ${updated.wardName} thành công!`);
      setEditingWard(null);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể cập nhật phí giao hàng'), 'error');
    },
  });

  const toggleWardMutation = useMutation({
    mutationFn: (id: number) => settingsApi.toggleWardActive(id),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['admin-wards'] });
      showToast(`Đã ${updated.isActive ? 'bật' : 'tắt'} phục vụ cho phường ${updated.wardName}!`);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể đổi trạng thái phục vụ'), 'error');
    },
  });

  const handleSettingChange = (key: string, value: string) => {
    setFormSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    saveSettingsMutation.mutate(formSettings);
  };

  return {
    activeTab,
    setActiveTab,
    toast,
    formSettings,
    isLoadingSettings,
    isSettingsError,
    refetchSettings,
    isSavingSettings: saveSettingsMutation.isPending,
    handleSettingChange,
    handleSaveSettings,
    districts,
    isDistrictsError,
    refetchDistricts,
    wards: wardsData?.content || [],
    totalWards: wardsData?.pagination?.totalElements ?? 0,
    totalWardPages: wardsData?.pagination?.totalPages ?? 1,
    isLoadingWards,
    isWardsError,
    refetchWards,
    districtFilter,
    setDistrictFilter,
    wardKeyword,
    setWardKeyword,
    activeFilter,
    setActiveFilter,
    wardPage,
    setWardPage,
    editingWard,
    setEditingWard,
    isUpdatingFee: updateFeeMutation.isPending,
    updateShippingFee: (id: number, fee: number) => updateFeeMutation.mutateAsync({ id, fee }),
    toggleWardActive: (id: number) => toggleWardMutation.mutate(id),
  };
}
