import React from 'react';
import { Edit2, Loader2, Trash2, UtensilsCrossed } from 'lucide-react';
import { ProductTile } from './ProductTile';
import type { Category, Product } from '../types';

interface ProductsTableProps {
  products: Product[];
  categoryMap: Map<number, Category>;
  isLoading: boolean;
  isError: boolean;
  isTogglingAvailability: boolean;
  onRetry: () => void;
  onToggleAvailability: (id: number, isAvailable: boolean) => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

const formatVnd = (amount: number) => amount.toLocaleString('vi-VN') + ' ₫';

export const ProductsTable: React.FC<ProductsTableProps> = ({
  products,
  categoryMap,
  isLoading,
  isError,
  isTogglingAvailability,
  onRetry,
  onToggleAvailability,
  onEdit,
  onDelete,
}) => {
  return (
    <div className="tbl-wrap">
      <table className="tbl">
        <thead>
          <tr>
            <th>Món</th>
            <th>Danh mục</th>
            <th>Giá</th>
            <th>Tồn kho</th>
            <th>Đã bán</th>
            <th>Hiển thị</th>
            <th style={{ textAlign: 'right' }}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={7}>
                <div
                  className="empty"
                  style={{
                    padding: '48px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <Loader2 size={28} className="spin" style={{ color: 'var(--volt, #FFC107)' }} />
                  <p className="muted" style={{ margin: 0 }}>
                    Đang tải danh sách món ăn từ máy chủ…
                  </p>
                </div>
              </td>
            </tr>
          ) : isError ? (
            <tr>
              <td colSpan={7}>
                <div
                  className="empty"
                  role="alert"
                  style={{
                    padding: '48px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  <p className="muted" style={{ margin: 0 }}>
                    Không thể tải danh sách món ăn.
                  </p>
                  <button className="btn btn-primary btn-sm" onClick={onRetry}>
                    Thử lại
                  </button>
                </div>
              </td>
            </tr>
          ) : products.length > 0 ? (
            products.map((p) => {
              const cat = categoryMap.get(p.categoryId);
              const displayCatName = p.categoryName || cat?.name || 'Chưa phân loại';
              const isDiscounted = p.discountPrice !== null && p.discountPrice < p.price;
              const discountPercent = isDiscounted ? Math.round((1 - p.discountPrice! / p.price) * 100) : 0;

              return (
                <tr key={p.id}>
                  <td className="td-main">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <ProductTile
                        art={p.art || cat?.art}
                        tint={p.tint || cat?.tint}
                        imageUrl={p.imgs?.[0] || p.thumbnailUrl || null}
                        name={p.name}
                        size="xs"
                      />
                      <div style={{ minWidth: 0 }}>
                        <b style={{ color: 'var(--ink)', display: 'block' }}>{p.name}</b>
                        <small className="muted">
                          #{p.id} · {p.slug ? p.slug.slice(0, 24) : ''}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td data-label="Danh mục">
                    <span style={{ color: 'var(--ink)' }}>{displayCatName}</span>
                  </td>

                  <td data-label="Giá">
                    <div>
                      {isDiscounted ? (
                        <div>
                          <b style={{ color: 'var(--volt, #FFC107)' }}>{formatVnd(p.discountPrice!)}</b>
                          <div style={{ fontSize: '12px' }}>
                            <s className="muted">{formatVnd(p.price)}</s>{' '}
                            <span style={{ color: 'var(--c-red, #ef4444)', fontWeight: 600 }}>
                              -{discountPercent}%
                            </span>
                          </div>
                        </div>
                      ) : (
                        <b>{formatVnd(p.price)}</b>
                      )}
                    </div>
                  </td>

                  <td data-label="Tồn kho">
                    <span
                      className={`pill ${
                        p.stockQuantity <= 0
                          ? 's-CANCELLED nodot'
                          : p.stockQuantity <= 5
                            ? 's-PENDING nodot'
                            : 'nodot'
                      }`}
                      style={{
                        backgroundColor:
                          p.stockQuantity <= 0
                            ? 'rgba(239, 68, 68, 0.15)'
                            : p.stockQuantity <= 5
                              ? 'rgba(245, 158, 11, 0.15)'
                              : 'rgba(255, 255, 255, 0.05)',
                        color:
                          p.stockQuantity <= 0
                            ? 'var(--c-red)'
                            : p.stockQuantity <= 5
                              ? 'var(--c-amber)'
                              : 'var(--ink)',
                      }}
                    >
                      {p.stockQuantity <= 0 ? 'Hết hàng' : p.stockQuantity}
                    </span>
                  </td>

                  <td data-label="Đã bán">
                    <span>{p.soldCountDisplay || p.soldCount.toLocaleString('vi-VN')}</span>
                  </td>

                  <td data-label="Hiển thị">
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={p.isAvailable}
                        disabled={isTogglingAvailability}
                        onChange={(e) => onToggleAvailability(p.id, e.target.checked)}
                        aria-label={`Hiển thị ${p.name}`}
                      />
                      <i></i>
                    </label>
                  </td>

                  <td className="td-act" style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        className="ibtn"
                        onClick={() => onEdit(p)}
                        aria-label={`Sửa ${p.name}`}
                        title="Sửa món"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        className="ibtn"
                        onClick={() => onDelete(p)}
                        aria-label={`Xóa ${p.name}`}
                        title="Xóa món"
                        style={{ color: 'var(--c-red, #ef4444)' }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={7}>
                <div className="empty" style={{ padding: '48px 20px', textAlign: 'center' }}>
                  <div
                    style={{
                      width: '54px',
                      height: '54px',
                      borderRadius: '16px',
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      display: 'grid',
                      placeItems: 'center',
                      margin: '0 auto 14px',
                      color: 'var(--c-amber, #f59e0b)',
                    }}
                  >
                    <UtensilsCrossed size={28} />
                  </div>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '6px' }}>Không có món phù hợp</h3>
                  <p className="muted" style={{ fontSize: '13.5px' }}>
                    Thử đổi bộ lọc danh mục, tình trạng hoặc từ khóa tìm kiếm.
                  </p>
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};
