import React from 'react';
import { AlertTriangle, CheckCircle2, MapPin, Sliders } from 'lucide-react';
import { SystemSettingsTab } from '../components/SystemSettingsTab';
import { ServiceWardsTab } from '../components/ServiceWardsTab';
import { useAdminSettings } from '../hooks/useAdminSettings';

export const SettingsPage: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    toast,
    formSettings,
    isLoadingSettings,
    isSettingsError,
    refetchSettings,
    isSavingSettings,
    handleSettingChange,
    handleSaveSettings,
    districts,
    isDistrictsError,
    refetchDistricts,
    wards,
    totalWards,
    totalWardPages,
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
    isUpdatingFee,
    updateShippingFee,
    toggleWardActive,
  } = useAdminSettings();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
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
          {toast.type === 'success' ? <CheckCircle2 size={20} /> : <AlertTriangle size={20} />}
          <div style={{ fontSize: '14px', lineHeight: 1.4 }}>{toast.message}</div>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--ink, #fff)', margin: 0 }}>
            Cấu hình & Địa bàn phục vụ
          </h2>
          <p className="muted" style={{ margin: '4px 0 0 0', fontSize: '14px' }}>
            Thiết lập các thông số vận hành hệ thống, biểu phí ship và danh sách phường/xã phục vụ
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid var(--border, rgba(255, 255, 255, 0.1))', paddingBottom: '2px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('SYSTEM')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px 8px 0 0',
            border: 'none',
            background: activeTab === 'SYSTEM' ? 'var(--surface-1, #1e2238)' : 'transparent',
            color: activeTab === 'SYSTEM' ? '#fff' : 'var(--muted, #94a3b8)',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            borderBottom: activeTab === 'SYSTEM' ? '2px solid var(--c-blue, #3b82f6)' : 'none',
          }}
        >
          <Sliders size={16} />
          <span>Cấu hình chung hệ thống</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('WARDS')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            borderRadius: '8px 8px 0 0',
            border: 'none',
            background: activeTab === 'WARDS' ? 'var(--surface-1, #1e2238)' : 'transparent',
            color: activeTab === 'WARDS' ? '#fff' : 'var(--muted, #94a3b8)',
            fontWeight: 600,
            fontSize: '14px',
            cursor: 'pointer',
            borderBottom: activeTab === 'WARDS' ? '2px solid var(--c-blue, #3b82f6)' : 'none',
          }}
        >
          <MapPin size={16} />
          <span>Khu vực & Phí giao hàng ({totalWards})</span>
        </button>
      </div>

      {activeTab === 'SYSTEM' ? (
        <SystemSettingsTab
          formSettings={formSettings}
          isLoading={isLoadingSettings}
          isError={isSettingsError}
          isSaving={isSavingSettings}
          onRetry={() => refetchSettings()}
          onSettingChange={handleSettingChange}
          onSubmit={handleSaveSettings}
        />
      ) : (
        <ServiceWardsTab
          districts={districts}
          isDistrictsError={isDistrictsError}
          onRetryDistricts={() => refetchDistricts()}
          wards={wards}
          totalWards={totalWards}
          totalWardPages={totalWardPages}
          isLoadingWards={isLoadingWards}
          isWardsError={isWardsError}
          onRetryWards={() => refetchWards()}
          wardKeyword={wardKeyword}
          onWardKeywordChange={(keyword) => {
            setWardKeyword(keyword);
            setWardPage(0);
          }}
          districtFilter={districtFilter}
          onDistrictFilterChange={(district) => {
            setDistrictFilter(district);
            setWardPage(0);
          }}
          activeFilter={activeFilter}
          onActiveFilterChange={(filter) => {
            setActiveFilter(filter);
            setWardPage(0);
          }}
          wardPage={wardPage}
          onWardPageChange={setWardPage}
          editingWard={editingWard}
          onEditWard={setEditingWard}
          isUpdatingFee={isUpdatingFee}
          onSaveFee={updateShippingFee}
          onToggleWardActive={toggleWardActive}
        />
      )}
    </div>
  );
};
