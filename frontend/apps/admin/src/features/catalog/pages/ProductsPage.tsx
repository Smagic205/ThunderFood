import React from 'react';
import { Check, Loader2, Plus, Search } from 'lucide-react';
import { ProductFormDrawer } from '../components/ProductFormDrawer';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { ProductsTable } from '../components/ProductsTable';
import { ProductsPaginationBar } from '../components/ProductsPaginationBar';
import { useAdminProducts } from '../hooks/useAdminProducts';
import type { ProductStockFilter } from '../types';

export const ProductsPage: React.FC = () => {
  const {
    searchQuery,
    setSearchQuery,
    selectedCatId,
    setSelectedCatId,
    sort,
    setSort,
    stockFilter,
    setStockFilter,
    setPage,
    size,
    setSize,
    categories,
    categoryMap,
    displayedProducts,
    pagination,
    isProductsLoading,
    isProductsFetching,
    isProductsError,
    refetchProducts,
    isCategoriesError,
    refetchCategories,
    isDrawerOpen,
    setIsDrawerOpen,
    editingProduct,
    deletingProduct,
    setDeletingProduct,
    toastMessage,
    handleOpenNew,
    handleOpenEdit,
    isSavingProduct,
    saveProduct,
    deleteProduct,
    isTogglingAvailability,
    toggleAvailability,
  } = useAdminProducts();

  return (
    <div>
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: '#1E2238',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
            padding: '12px 20px',
            borderRadius: '14px',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <Check size={18} color="var(--volt, #FFC107)" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="ah">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <h2 style={{ margin: 0 }}>Quản lý món ăn</h2>
            {isProductsFetching && !isProductsLoading && (
              <Loader2 size={16} className="spin" style={{ color: 'var(--volt, #FFC107)' }} />
            )}
          </div>
          <p>
            Tổng cộng <b>{pagination.totalElements}</b> món ăn trong cơ sở dữ liệu.
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={handleOpenNew}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
        >
          <Plus size={18} />
          Thêm món
        </button>
      </div>

      <div className="card panel-t">
        <div
          className="filters-bar"
          style={{
            padding: '16px',
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div className="input-ic" style={{ flex: '1 1 240px', maxWidth: '340px' }}>
            <Search size={18} className="muted" />
            <input
              className="input"
              type="search"
              placeholder="Tìm theo tên món..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Tìm món"
            />
          </div>

          <select
            className="select"
            value={selectedCatId}
            onChange={(e) => {
              setSelectedCatId(Number(e.target.value));
              setPage(1);
            }}
            style={{ width: 'auto', minWidth: '160px' }}
            aria-label="Danh mục"
          >
            <option value={0}>Tất cả danh mục ({categories.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            className="select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            style={{ width: 'auto', minWidth: '150px' }}
            aria-label="Sắp xếp"
          >
            <option value="bestSelling">Bán chạy nhất</option>
            <option value="newest">Mới nhất</option>
            <option value="rating">Đánh giá cao</option>
            <option value="priceAsc">Giá: Thấp đến cao</option>
            <option value="priceDesc">Giá: Cao đến thấp</option>
          </select>

          <select
            className="select"
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value as ProductStockFilter);
              setPage(1);
            }}
            style={{ width: 'auto', minWidth: '140px' }}
            aria-label="Tình trạng"
          >
            <option value="all">Mọi tình trạng</option>
            <option value="in">Còn hàng</option>
            <option value="out">Hết hàng</option>
            <option value="hidden">Đang ẩn</option>
          </select>
        </div>

        {isCategoriesError && (
          <div className="card card-p" role="alert" style={{ marginBottom: '12px' }}>
            Không thể tải danh sách danh mục.{' '}
            <button className="tlink" onClick={() => refetchCategories()}>
              Thử lại
            </button>
          </div>
        )}

        <ProductsTable
          products={displayedProducts}
          categoryMap={categoryMap}
          isLoading={isProductsLoading}
          isError={isProductsError}
          isTogglingAvailability={isTogglingAvailability}
          onRetry={() => refetchProducts()}
          onToggleAvailability={toggleAvailability}
          onEdit={handleOpenEdit}
          onDelete={setDeletingProduct}
        />

        <ProductsPaginationBar
          pagination={pagination}
          size={size}
          isFetching={isProductsFetching}
          onPageChange={setPage}
          onSizeChange={(newSize) => {
            setSize(newSize);
            setPage(1);
          }}
        />
      </div>

      <ProductFormDrawer
        isOpen={isDrawerOpen}
        product={editingProduct}
        categories={categories}
        isSubmitting={isSavingProduct}
        onClose={() => setIsDrawerOpen(false)}
        onSave={saveProduct}
      />

      <ConfirmDeleteModal
        isOpen={!!deletingProduct}
        title="Xóa món ăn?"
        description={`“${deletingProduct?.name}” sẽ bị xóa khỏi thực đơn cửa hàng. Các đơn hàng cũ đã đặt vẫn giữ nguyên lịch sử.`}
        confirmLabel="Xóa món"
        onClose={() => setDeletingProduct(null)}
        onConfirm={() => {
          if (deletingProduct) {
            deleteProduct(deletingProduct.id);
          }
        }}
      />
    </div>
  );
};
