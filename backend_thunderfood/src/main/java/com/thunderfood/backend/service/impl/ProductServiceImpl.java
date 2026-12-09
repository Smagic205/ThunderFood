package com.thunderfood.backend.service.impl;

import com.thunderfood.backend.config.cache.CacheNames;
import com.thunderfood.backend.config.security.SecurityUtils;
import com.thunderfood.backend.dto.common.PageResponse;
import com.thunderfood.backend.dto.product.*;
import com.thunderfood.backend.entity.Category;
import com.thunderfood.backend.entity.Product;
import com.thunderfood.backend.entity.ProductImage;
import com.thunderfood.backend.exception.ResourceNotFoundException;
import com.thunderfood.backend.repository.*;
import com.thunderfood.backend.service.ProductService;
import com.thunderfood.backend.util.SlugUtils;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final WishlistRepository wishlistRepository;
    private final CartItemRepository cartItemRepository;
    private final ReviewRepository reviewRepository;
    private final SystemSettingRepository systemSettingRepository;
    private final CategoryRepository categoryRepository;

    @Autowired(required = false)
    private ProductCatalogCacheService catalogCacheService;

    private ProductCatalogCacheService resolveCatalogCacheService() {
        if (catalogCacheService != null) {
            return catalogCacheService;
        }
        return new ProductCatalogCacheService(
                productRepository,
                productImageRepository,
                reviewRepository,
                systemSettingRepository
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductListItemResponse> getProducts(ProductFilterRequest filter) {
        if (filter == null) {
            filter = new ProductFilterRequest();
        }
        int page = filter.getPage();
        int size = filter.getSize();

        if (page < 1) {
            throw new IllegalArgumentException("Số trang (page) phải lớn hơn hoặc bằng 1");
        }
        if (size < 1 || size > 50) {
            throw new IllegalArgumentException("Kích thước trang (size) phải từ 1 đến 50");
        }

        CachedProductCatalogPage cachedPage = resolveCatalogCacheService()
                .getPublicProductList(buildFilterCacheKey(filter), filter);

        List<CachedProductCatalogItem> cachedItems = cachedPage.getContent();
        if (cachedItems == null || cachedItems.isEmpty()) {
            return PageResponse.<ProductListItemResponse>builder()
                    .content(Collections.emptyList())
                    .pagination(cachedPage.getPagination())
                    .build();
        }

        List<Long> productIds = cachedItems.stream().map(CachedProductCatalogItem::getId).toList();
        Long currentUserId = SecurityUtils.getCurrentUserId().orElse(null);
        Set<Long> favoriteProductIds = (currentUserId != null)
                ? wishlistRepository.findProductIdsByUserIdAndProductIdIn(currentUserId, productIds)
                : Collections.emptySet();

        Map<Long, Integer> cartQuantityMap = new HashMap<>();
        if (currentUserId != null) {
            List<Object[]> cartRows = cartItemRepository.findCartQuantitiesByUserIdAndProductIdIn(currentUserId, productIds);
            for (Object[] row : cartRows) {
                Long pId = (Long) row[0];
                Integer qty = (Integer) row[1];
                cartQuantityMap.put(pId, qty != null ? qty : 0);
            }
        }

        List<ProductListItemResponse> content = cachedItems.stream().map(item -> ProductListItemResponse.builder()
                .id(item.getId())
                .name(item.getName())
                .slug(item.getSlug())
                .categoryName(item.getCategoryName())
                .thumbnailUrl(item.getThumbnailUrl())
                .price(item.getPrice())
                .originalPrice(item.getOriginalPrice())
                .ratingAverage(item.getRatingAverage())
                .soldCount(item.getSoldCount())
                .soldCountDisplay(item.getSoldCountDisplay())
                .isFavorite(favoriteProductIds.contains(item.getId()))
                .cartQuantity(cartQuantityMap.getOrDefault(item.getId(), 0))
                .canPurchase(currentUserId != null && item.isInStock())
                .build()
        ).toList();

        return PageResponse.<ProductListItemResponse>builder()
                .content(content)
                .pagination(cachedPage.getPagination())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductListItemResponse> getProducts(
            int page,
            int size,
            Integer categoryId,
            String categorySlug,
            String keyword,
            String sort
    ) {
        ProductFilterRequest filter = ProductFilterRequest.builder()
                .page(page)
                .size(size)
                .categoryId(categoryId)
                .categorySlug(categorySlug)
                .keyword(keyword)
                .sort(sort)
                .build();
        return getProducts(filter);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDetailResponse getProductById(Long id) {
        ProductDetailResponse detail = resolveCatalogCacheService().getPublicProductDetailById(id);
        return enrichProductDetailForCurrentUser(detail);
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDetailResponse getProductBySlug(String slug) {
        ProductDetailResponse detail = resolveCatalogCacheService().getPublicProductDetailBySlug(slug);
        return enrichProductDetailForCurrentUser(detail);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductListItemResponse> getProductsByCategorySlug(
            String categorySlug,
            ProductFilterRequest filter
    ) {
        if (categorySlug == null || categorySlug.trim().isEmpty()) {
            throw new IllegalArgumentException("Slug danh mục không được để trống");
        }

        Category category = categoryRepository.findBySlugAndIsActiveTrue(categorySlug.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục"));

        if (filter == null) {
            filter = new ProductFilterRequest();
        }
        filter.setCategoryId(category.getId());
        filter.setCategorySlug(null);
        filter.setCategory(null);

        return getProducts(filter);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductListItemResponse> getProductsByCategorySlug(
            String categorySlug,
            int page,
            int size,
            String keyword,
            String sort
    ) {
        ProductFilterRequest filter = ProductFilterRequest.builder()
                .page(page)
                .size(size)
                .keyword(keyword)
                .sort(sort)
                .build();
        return getProductsByCategorySlug(categorySlug, filter);
    }

    private ProductDetailResponse enrichProductDetailForCurrentUser(ProductDetailResponse detail) {
        Long currentUserId = SecurityUtils.getCurrentUserId().orElse(null);
        boolean inStock = detail.getStockStatus() != null && "IN_STOCK".equals(detail.getStockStatus().getCode());
        boolean isFavorite = currentUserId != null
                && wishlistRepository.existsByUserIdAndProductId(currentUserId, detail.getId());
        int cartQuantity = currentUserId != null
                ? cartItemRepository.findQuantityByUserIdAndProductId(currentUserId, detail.getId()).orElse(0)
                : 0;
        boolean canPurchase = currentUserId != null && inStock;

        return detail.toBuilder()
                .isFavorite(isFavorite)
                .cartQuantity(cartQuantity)
                .canPurchase(canPurchase)
                .build();
    }

    private String buildFilterCacheKey(ProductFilterRequest filter) {
        String slug = filter.getEffectiveCategorySlug();
        String keyword = filter.getKeyword() != null ? filter.getKeyword().trim().toLowerCase(Locale.ROOT) : "";
        String priceRange = filter.getPriceRange() != null ? filter.getPriceRange().trim().toLowerCase(Locale.ROOT) : "";
        String ratingRange = filter.getRatingRange() != null ? filter.getRatingRange().trim().toLowerCase(Locale.ROOT) : "";
        String sort = filter.getSort() != null ? filter.getSort().trim().toLowerCase(Locale.ROOT) : "bestselling";

        return String.join("|",
                String.valueOf(filter.getPage()),
                String.valueOf(filter.getSize()),
                String.valueOf(filter.getCategoryId()),
                slug != null ? slug.toLowerCase(Locale.ROOT) : "",
                keyword,
                priceRange,
                String.valueOf(filter.getMinPrice()),
                String.valueOf(filter.getMaxPrice()),
                ratingRange,
                String.valueOf(filter.getMinRating()),
                String.valueOf(filter.getMaxRating()),
                String.valueOf(filter.getHasDiscount()),
                String.valueOf(filter.getMinSoldCount()),
                String.valueOf(filter.getBestSeller()),
                sort
        );
    }

    @Override
    @Transactional(readOnly = true)
    public ProductAdminResponse getProductDetailForAdmin(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));
        return mapToAdminResponse(product);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public ProductAdminResponse createProduct(ProductCreateRequest request) {
        String name = request.getName().trim();
        String slug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? request.getSlug().trim()
                : SlugUtils.toSlug(name);

        if (productRepository.existsBySlug(slug)) {
            throw new IllegalArgumentException("Slug '" + slug + "' đã tồn tại, vui lòng chọn slug khác hoặc đổi tên món");
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + request.getCategoryId()));

        if (request.getDiscountPrice() != null && request.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0) {
            if (request.getDiscountPrice().compareTo(request.getPrice()) >= 0) {
                throw new IllegalArgumentException("Giá khuyến mãi phải nhỏ hơn giá gốc");
            }
        }

        Product product = Product.builder()
                .category(category)
                .name(name)
                .slug(slug)
                .description(request.getDescription())
                .price(request.getPrice())
                .discountPrice(request.getDiscountPrice())
                .stockQuantity(request.getStockQuantity() != null ? request.getStockQuantity() : 0)
                .soldCount(0)
                .avgRating(BigDecimal.ZERO)
                .isAvailable(request.getIsAvailable() != null ? request.getIsAvailable() : true)
                .build();

        Product savedProduct = productRepository.save(product);

        saveProductImages(savedProduct, request.getImages());

        return mapToAdminResponse(savedProduct);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, key = "#id"),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public ProductAdminResponse updateProduct(Long id, ProductUpdateRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));

        String name = request.getName().trim();
        String slug = (request.getSlug() != null && !request.getSlug().isBlank())
                ? request.getSlug().trim()
                : SlugUtils.toSlug(name);

        if (productRepository.existsBySlugAndIdNot(slug, id)) {
            throw new IllegalArgumentException("Slug '" + slug + "' đã tồn tại trên một món ăn khác");
        }

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + request.getCategoryId()));

        if (request.getDiscountPrice() != null && request.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0) {
            if (request.getDiscountPrice().compareTo(request.getPrice()) >= 0) {
                throw new IllegalArgumentException("Giá khuyến mãi phải nhỏ hơn giá gốc");
            }
        }

        product.setName(name);
        product.setSlug(slug);
        product.setCategory(category);
        product.setPrice(request.getPrice());
        product.setDiscountPrice(request.getDiscountPrice());
        if (request.getStockQuantity() != null) {
            product.setStockQuantity(request.getStockQuantity());
        }
        product.setDescription(request.getDescription());
        if (request.getIsAvailable() != null) {
            product.setIsAvailable(request.getIsAvailable());
        }

        Product updatedProduct = productRepository.save(product);

        if (request.getImages() != null) {
            productImageRepository.deleteByProductId(id);
            saveProductImages(updatedProduct, request.getImages());
        }

        return mapToAdminResponse(updatedProduct);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, key = "#id"),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public ProductAdminResponse updateProductAvailability(Long id, Boolean isAvailable) {
        if (isAvailable == null) {
            throw new IllegalArgumentException("Trạng thái hiển thị không được để trống");
        }

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));
        product.setIsAvailable(isAvailable);
        Product saved = productRepository.save(product);
        if (Boolean.FALSE.equals(isAvailable)) {
            cartItemRepository.deleteByProductId(id);
        }
        return mapToAdminResponse(saved);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, key = "#id"),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));

        // Xóa mềm: Chuyển isAvailable sang false
        product.setIsAvailable(false);
        productRepository.save(product);

        // Xóa món ăn khỏi giỏ hàng của người dùng
        cartItemRepository.deleteByProductId(id);
    }

    private void saveProductImages(Product product, List<ProductImageRequest> imageRequests) {
        if (imageRequests == null || imageRequests.isEmpty()) {
            return;
        }

        // Đảm bảo chỉ có tối đa 1 ảnh là thumbnail
        boolean hasThumbnail = imageRequests.stream().anyMatch(img -> Boolean.TRUE.equals(img.getIsThumbnail()));
        boolean firstSet = false;

        List<ProductImage> imageEntities = new ArrayList<>();
        for (int i = 0; i < imageRequests.size(); i++) {
            ProductImageRequest req = imageRequests.get(i);
            boolean isThumb = false;
            if (hasThumbnail) {
                if (Boolean.TRUE.equals(req.getIsThumbnail()) && !firstSet) {
                    isThumb = true;
                    firstSet = true;
                }
            } else if (i == 0) {
                isThumb = true;
            }

            imageEntities.add(ProductImage.builder()
                    .product(product)
                    .imageUrl(req.getImageUrl().trim())
                    .isThumbnail(isThumb)
                    .sortOrder(req.getSortOrder() != null ? req.getSortOrder() : i)
                    .build());
        }
        productImageRepository.saveAll(imageEntities);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ProductAdminResponse> getAllProductsForAdmin(
            String keyword,
            Integer categoryId,
            Boolean isAvailable,
            org.springframework.data.domain.Pageable pageable
    ) {
        Specification<Product> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (keyword != null && !keyword.trim().isEmpty()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("slug")), pattern)
                ));
            }

            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }

            if (isAvailable != null) {
                predicates.add(cb.equal(root.get("isAvailable"), isAvailable));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        Page<Product> page = productRepository.findAll(spec, pageable);
        List<Long> productIds = page.getContent().stream().map(Product::getId).toList();
        Map<Long, List<ProductImage>> imagesByProductId = productIds.isEmpty()
                ? Collections.emptyMap()
                : productImageRepository.findByProductIdInOrderByPriority(productIds).stream()
                        .collect(Collectors.groupingBy(img -> img.getProduct().getId()));

        List<ProductAdminResponse> items = page.getContent().stream()
                .map(p -> mapToAdminResponse(p, imagesByProductId.getOrDefault(p.getId(), Collections.emptyList())))
                .toList();

        com.thunderfood.backend.dto.common.PaginationInfo pagination = com.thunderfood.backend.dto.common.PaginationInfo.builder()
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .hasNext(page.hasNext())
                .hasPrevious(page.hasPrevious())
                .build();

        return PageResponse.<ProductAdminResponse>builder()
                .content(items)
                .pagination(pagination)
                .build();
    }

    private ProductAdminResponse mapToAdminResponse(Product product) {
        List<ProductImage> imageEntities = productImageRepository
                .findByProductIdOrderByIsThumbnailDescSortOrderAsc(product.getId());
        return mapToAdminResponse(product, imageEntities);
    }

    private ProductAdminResponse mapToAdminResponse(Product product, List<ProductImage> imageEntities) {
        CategoryBriefDto categoryDto = null;
        if (product.getCategory() != null) {
            categoryDto = CategoryBriefDto.builder()
                    .id(product.getCategory().getId())
                    .name(product.getCategory().getName())
                    .slug(product.getCategory().getSlug())
                    .build();
        }

        List<ProductImageDto> images = imageEntities.stream()
                .map(img -> ProductImageDto.builder()
                        .url(img.getImageUrl())
                        .isMain(Boolean.TRUE.equals(img.getIsThumbnail()))
                        .build())
                .toList();

        return ProductAdminResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .slug(product.getSlug())
                .category(categoryDto)
                .price(product.getPrice())
                .discountPrice(product.getDiscountPrice())
                .stockQuantity(product.getStockQuantity())
                .soldCount(product.getSoldCount())
                .avgRating(product.getAvgRating())
                .isAvailable(product.getIsAvailable())
                .description(product.getDescription())
                .images(images)
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}

