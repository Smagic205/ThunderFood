import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ProductPageResponse } from '../types';

interface ProductsPaginationBarProps {
  pagination: ProductPageResponse['pagination'];
  size: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

function getPageNumbers(current: number, total: number): (number | '...')[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | '...')[] = [];
  if (current <= 3) {
    pages.push(1, 2, 3, 4, '...', total);
  } else if (current >= total - 2) {
    pages.push(1, '...', total - 3, total - 2, total - 1, total);
  } else {
    pages.push(1, '...', current - 1, current, current + 1, '...', total);
  }
  return pages;
}

export const ProductsPaginationBar: React.FC<ProductsPaginationBarProps> = ({
  pagination,
  size,
  isFetching,
  onPageChange,
  onSizeChange,
}) => {
  if (pagination.totalElements <= 0) return null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        padding: '14px 20px',
        borderTop: '1px solid var(--line, rgba(255, 255, 255, 0.08))',
        backgroundColor: 'var(--surface-2, rgba(255, 255, 255, 0.02))',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <span className="muted" style={{ fontSize: '13.5px' }}>
          Hiển thị{' '}
          <b style={{ color: 'var(--ink)' }}>{(pagination.page - 1) * pagination.size + 1}</b> –{' '}
          <b style={{ color: 'var(--ink)' }}>
            {Math.min(pagination.page * pagination.size, pagination.totalElements)}
          </b>{' '}
          trên tổng số <b style={{ color: 'var(--ink)' }}>{pagination.totalElements}</b> món
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span className="muted" style={{ fontSize: '13px' }}>
            Mỗi trang:
          </span>
          <select
            className="select"
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            style={{
              padding: '3px 8px',
              fontSize: '13px',
              width: 'auto',
              minWidth: '70px',
              height: '32px',
            }}
            aria-label="Số món mỗi trang"
          >
            <option value={10}>10</option>
            <option value={15}>15</option>
            <option value={20}>20</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <button
          className="btn btn-ghost"
          onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
          disabled={pagination.page <= 1 || isFetching}
          style={{
            padding: '6px 12px',
            fontSize: '13px',
            height: '34px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
          aria-label="Trang trước"
        >
          <ChevronLeft size={16} />
          <span>Trước</span>
        </button>

        <div style={{ display: 'flex', gap: '4px' }}>
          {getPageNumbers(pagination.page, pagination.totalPages).map((pNum, idx) =>
            pNum === '...' ? (
              <span
                key={`ellipsis-${idx}`}
                style={{
                  width: '34px',
                  height: '34px',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'var(--muted)',
                  fontSize: '13px',
                }}
              >
                …
              </span>
            ) : (
              <button
                key={`page-${pNum}`}
                onClick={() => onPageChange(Number(pNum))}
                disabled={isFetching}
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  fontSize: '13.5px',
                  fontWeight: 600,
                  border: '1px solid',
                  borderColor:
                    pNum === pagination.page ? 'var(--volt, #FFC107)' : 'rgba(255, 255, 255, 0.1)',
                  backgroundColor:
                    pNum === pagination.page ? 'var(--volt, #FFC107)' : 'rgba(255, 255, 255, 0.04)',
                  color: pNum === pagination.page ? '#000' : 'var(--ink)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                aria-label={`Trang ${pNum}`}
                aria-current={pNum === pagination.page ? 'page' : undefined}
              >
                {pNum}
              </button>
            )
          )}
        </div>

        <button
          className="btn btn-ghost"
          onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
          disabled={pagination.page >= pagination.totalPages || isFetching}
          style={{
            padding: '6px 12px',
            fontSize: '13px',
            height: '34px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
          }}
          aria-label="Trang sau"
        >
          <span>Sau</span>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
};
