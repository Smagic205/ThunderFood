import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@thunderfood/api';
import { catalogApi } from '../api/catalogApi';
import type { Category, Product, ProductStockFilter } from '../types';

export function useAdminProducts() {
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');
  const [selectedCatId, setSelectedCatId] = useState<number>(0);
  const [sort, setSort] = useState<string>('bestSelling');
  const [stockFilter, setStockFilter] = useState<ProductStockFilter>('all');

  const [page, setPage] = useState<number>(1);
  const [size, setSize] = useState<number>(10);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(searchQuery.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const {
    data: productData,
    isLoading: isProductsLoading,
    isFetching: isProductsFetching,
    isError: isProductsError,
    refetch: refetchProducts,
  } = useQuery({
    queryKey: ['admin-products', { page, size, categoryId: selectedCatId, keyword: debouncedKeyword, sort }],
    queryFn: () =>
      catalogApi.getProducts({
        page,
        size,
        categoryId: selectedCatId > 0 ? selectedCatId : undefined,
        keyword: debouncedKeyword,
        sort,
      }),
    placeholderData: keepPreviousData,
  });

  const {
    data: categories = [],
    isError: isCategoriesError,
    refetch: refetchCategories,
  } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: catalogApi.getCategories,
  });

  const products = productData?.content || [];
  const pagination = productData?.pagination || {
    page: 1,
    size: 10,
    totalElements: 0,
    totalPages: 1,
    hasNext: false,
    hasPrevious: false,
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const saveProductMutation = useMutation({
    mutationFn: (data: Partial<Product>) => catalogApi.saveProduct(data),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      showToast(editingProduct ? `Đã lưu thay đổi món “${saved.name}”` : `Đã thêm món mới “${saved.name}”`);
      setIsDrawerOpen(false);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Có lỗi xảy ra khi lưu món ăn'));
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: (id: number) => catalogApi.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      showToast('Đã xóa món ăn khỏi thực đơn');
      setDeletingProduct(null);
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể xóa món ăn'));
    },
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: ({ id, isAvailable }: { id: number; isAvailable: boolean }) =>
      catalogApi.toggleProductAvailability(id, isAvailable),
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      showToast(vars.isAvailable ? 'Đã hiển thị món trên cửa hàng' : 'Đã ẩn món khỏi thực đơn');
    },
    onError: (err: unknown) => {
      showToast(getErrorMessage(err, 'Không thể cập nhật trạng thái món ăn'));
    },
  });

  const categoryMap = useMemo(() => {
    return new Map<number, Category>(categories.map((c) => [c.id, c]));
  }, [categories]);

  const displayedProducts = useMemo(() => {
    if (stockFilter === 'all') return products;
    return products.filter((p) => {
      if (stockFilter === 'in') return p.isAvailable && p.stockQuantity > 0;
      if (stockFilter === 'out') return p.isAvailable && p.stockQuantity <= 0;
      if (stockFilter === 'hidden') return !p.isAvailable;
      return true;
    });
  }, [products, stockFilter]);

  const handleOpenNew = () => {
    setEditingProduct(null);
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = async (p: Product) => {
    try {
      const fullDetail = await catalogApi.getProductById(p.id);
      setEditingProduct(fullDetail || p);
    } catch {
      setEditingProduct(p);
    }
    setIsDrawerOpen(true);
  };

  return {
    searchQuery,
    setSearchQuery,
    selectedCatId,
    setSelectedCatId,
    sort,
    setSort,
    stockFilter,
    setStockFilter,
    page,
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
    isSavingProduct: saveProductMutation.isPending,
    saveProduct: (data: Partial<Product>) => saveProductMutation.mutate(data),
    deleteProduct: (id: number) => deleteProductMutation.mutate(id),
    isTogglingAvailability: toggleAvailabilityMutation.isPending,
    toggleAvailability: (id: number, isAvailable: boolean) =>
      toggleAvailabilityMutation.mutate({ id, isAvailable }),
  };
}
