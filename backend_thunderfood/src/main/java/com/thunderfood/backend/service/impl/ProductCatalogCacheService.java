package com.thunderfood.backend.service.impl;

import com.thunderfood.backend.config.cache.CacheNames;
import com.thunderfood.backend.dto.common.PaginationInfo;
import com.thunderfood.backend.dto.product.*;
import com.thunderfood.backend.entity.Product;
import com.thunderfood.backend.entity.ProductImage;
import com.thunderfood.backend.entity.SystemSetting;
import com.thunderfood.backend.exception.ResourceNotFoundException;
import com.thunderfood.backend.repository.ProductImageRepository;
import com.thunderfood.backend.repository.ProductRepository;
import com.thunderfood.backend.repository.ReviewRepository;
import com.thunderfood.backend.repository.SystemSettingRepository;
import com.thunderfood.backend.util.SoldCountFormatter;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Bean tách riêng để cache dữ liệu sản phẩm công khai vào Redis
 * (tránh lẫn dữ liệu cá nhân hóa isFavorite / cartQuantity / canPurchase giữa các user).
 */
@Service
@RequiredArgsConstructor
public class ProductCatalogCacheService {

    private final ProductRepository productRepository;
    private final ProductImageRepository productImageRepository;
    private final ReviewRepository reviewRepository;
    private final SystemSettingRepository systemSettingRepository;

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheNames.PRODUCTS_LIST, key = "#cacheKey")
    public CachedProductCatalogPage getPublicProductList(String cacheKey, ProductFilterRequest filter) {
        int page = filter.getPage();
        int size = filter.getSize();

        Sort sortObj = resolveSort(filter.getSort());
        Specification<Product> spec = buildSpecification(filter);

        Pageable pageable = PageRequest.of(page - 1, size, sortObj);
        Page<Product> productPage = productRepository.findAll(spec, pageable);

        long totalElements = productPage.getTotalElements();
        int totalPages = productPage.getTotalPages();
        boolean hasNext = page < totalPages;
        boolean hasPrevious = page > 1 && totalPages > 0;

        PaginationInfo pagination = PaginationInfo.builder()
                .page(page)
                .size(size)
                .totalElements(totalElements)
                .totalPages(totalPages)
                .hasNext(hasNext)
                .hasPrevious(hasPrevious)
                .build();

        List<Product> products = productPage.getContent();
        if (products.isEmpty()) {
            return CachedProductCatalogPage.builder()
                    .content(new ArrayList<>())
                    .pagination(pagination)
                    .build();
        }

        List<Long> productIds = products.stream().map(Product::getId).toList();
        Map<Long, String> thumbnailMap = new HashMap<>();
        List<ProductImage> images = productImageRepository.findByProductIdInOrderByPriority(productIds);
        for (ProductImage pi : images) {
            if (pi.getProduct() != null) {
                thumbnailMap.putIfAbsent(pi.getProduct().getId(), pi.getImageUrl());
            }
        }

        List<CachedProductCatalogItem> content = products.stream().map(p -> {
            BigDecimal effectivePrice = (p.getDiscountPrice() != null && p.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0)
                    ? p.getDiscountPrice()
                    : p.getPrice();
            BigDecimal originalPrice = (p.getDiscountPrice() != null
                    && p.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0
                    && p.getDiscountPrice().compareTo(p.getPrice()) < 0)
                    ? p.getPrice()
                    : null;

            boolean inStock = Boolean.TRUE.equals(p.getIsAvailable())
                    && p.getStockQuantity() != null
                    && p.getStockQuantity() > 0;

            return CachedProductCatalogItem.builder()
                    .id(p.getId())
                    .name(p.getName())
                    .slug(p.getSlug())
                    .categoryName(p.getCategory() != null ? p.getCategory().getName() : null)
                    .thumbnailUrl(thumbnailMap.get(p.getId()))
                    .price(effectivePrice)
                    .originalPrice(originalPrice)
                    .ratingAverage(p.getAvgRating() != null ? p.getAvgRating().doubleValue() : 0.0)
                    .soldCount(p.getSoldCount() != null ? p.getSoldCount() : 0)
                    .soldCountDisplay(SoldCountFormatter.format(p.getSoldCount()))
                    .inStock(inStock)
                    .build();
        }).collect(Collectors.toCollection(ArrayList::new));

        return CachedProductCatalogPage.builder()
                .content(content)
                .pagination(pagination)
                .build();
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, key = "#id")
    public ProductDetailResponse getPublicProductDetailById(Long id) {
        Product product = productRepository.findByIdAndIsAvailableTrue(id)
                .filter(p -> p.getCategory() == null || Boolean.TRUE.equals(p.getCategory().getIsActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        return mapToPublicDetailResponse(product);
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, key = "#slug == null ? '' : #slug.trim()")
    public ProductDetailResponse getPublicProductDetailBySlug(String slug) {
        Product product = productRepository.findBySlugAndIsAvailableTrue(slug)
                .filter(p -> p.getCategory() == null || Boolean.TRUE.equals(p.getCategory().getIsActive()))
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        return mapToPublicDetailResponse(product);
    }

    private ProductDetailResponse mapToPublicDetailResponse(Product product) {
        CategoryBriefDto categoryDto = null;
        if (product.getCategory() != null) {
            categoryDto = CategoryBriefDto.builder()
                    .id(product.getCategory().getId())
                    .name(product.getCategory().getName())
                    .slug(product.getCategory().getSlug())
                    .build();
        }

        List<String> badges = new ArrayList<>();
        if (product.getCategory() != null && product.getCategory().getName() != null) {
            badges.add(product.getCategory().getName());
        }
        if (product.getSoldCount() != null && product.getSoldCount() >= 100) {
            badges.add("Bán chạy");
        }

        List<ProductImage> imageEntities = productImageRepository
                .findByProductIdOrderByIsThumbnailDescSortOrderAsc(product.getId());
        List<ProductImageDto> images = imageEntities.stream()
                .map(img -> ProductImageDto.builder()
                        .url(img.getImageUrl())
                        .isMain(Boolean.TRUE.equals(img.getIsThumbnail()))
                        .build())
                .collect(Collectors.toCollection(ArrayList::new));

        long reviewCount = reviewRepository.countByProductIdAndIsHiddenFalse(product.getId());

        BigDecimal effectivePrice = (product.getDiscountPrice() != null && product.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0)
                ? product.getDiscountPrice()
                : product.getPrice();
        BigDecimal originalPrice = (product.getDiscountPrice() != null
                && product.getDiscountPrice().compareTo(BigDecimal.ZERO) > 0
                && product.getDiscountPrice().compareTo(product.getPrice()) < 0)
                ? product.getPrice()
                : null;

        boolean inStock = Boolean.TRUE.equals(product.getIsAvailable())
                && product.getStockQuantity() != null
                && product.getStockQuantity() > 0;
        StockStatusDto stockStatus = StockStatusDto.builder()
                .code(inStock ? "IN_STOCK" : "OUT_OF_STOCK")
                .label(inStock ? "Còn hàng" : "Hết hàng")
                .build();

        Map<String, String> settingsMap = new HashMap<>();
        for (SystemSetting setting : systemSettingRepository.findBySettingKeyIn(
                List.of("FREE_SHIPPING_THRESHOLD", "ESTIMATE_DELIVERY_MINUTES", "KITCHEN_ADDRESS"))) {
            if (setting.getSettingKey() != null && setting.getSettingValue() != null) {
                settingsMap.put(setting.getSettingKey(), setting.getSettingValue());
            }
        }

        BigDecimal freeShipThreshold = settingsMap.containsKey("FREE_SHIPPING_THRESHOLD")
                ? new BigDecimal(settingsMap.get("FREE_SHIPPING_THRESHOLD"))
                : new BigDecimal("200000");
        Integer estimateMinutes = settingsMap.containsKey("ESTIMATE_DELIVERY_MINUTES")
                ? Integer.parseInt(settingsMap.get("ESTIMATE_DELIVERY_MINUTES"))
                : 30;

        DeliveryInfoDto delivery = DeliveryInfoDto.builder()
                .estimateMinutes(estimateMinutes)
                .freeShipThreshold(freeShipThreshold)
                .build();

        List<String> highlights = new ArrayList<>(List.of("Nấu tươi khi có đơn", "Đóng gói giữ nhiệt"));
        String kitchenAddress = settingsMap.getOrDefault("KITCHEN_ADDRESS", "86 Hàng Bài, Hoàn Kiếm, Hà Nội");

        ProductDetailsDto details = ProductDetailsDto.builder()
                .prepTime("10 đến 15 phút")
                .consumeWithin("60 phút sau khi nhận")
                .kitchenAddress(kitchenAddress)
                .allergens("Có thể chứa gluten, sữa, trứng")
                .build();

        return ProductDetailResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .slug(product.getSlug())
                .category(categoryDto)
                .badges(badges)
                .images(images)
                .ratingAverage(product.getAvgRating() != null ? product.getAvgRating().doubleValue() : 0.0)
                .reviewCount(reviewCount)
                .soldCount(product.getSoldCount() != null ? product.getSoldCount() : 0)
                .soldCountDisplay(SoldCountFormatter.format(product.getSoldCount()))
                .price(effectivePrice)
                .originalPrice(originalPrice)
                .shortDescription(null)
                .description(product.getDescription())
                .stockStatus(stockStatus)
                .delivery(delivery)
                .highlights(highlights)
                .details(details)
                .isFavorite(false)
                .cartQuantity(0)
                .canPurchase(false)
                .build();
    }

    private Sort resolveSort(String sort) {
        if ("rating".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Direction.DESC, "avgRating").and(Sort.by(Sort.Direction.DESC, "soldCount"));
        } else if ("priceAsc".equalsIgnoreCase(sort) || "priceDesc".equalsIgnoreCase(sort)
                || "discountDesc".equalsIgnoreCase(sort) || "discount".equalsIgnoreCase(sort)) {
            return Sort.unsorted();
        } else if ("newest".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id"));
        } else if ("soldCountAsc".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Direction.ASC, "soldCount").and(Sort.by(Sort.Direction.ASC, "id"));
        }
        return Sort.by(Sort.Direction.DESC, "soldCount").and(Sort.by(Sort.Direction.DESC, "id"));
    }

    private Specification<Product> buildSpecification(ProductFilterRequest filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            predicates.add(cb.isTrue(root.get("isAvailable")));
            predicates.add(cb.isTrue(root.get("category").get("isActive")));

            if (filter.getCategoryId() != null) {
                predicates.add(cb.equal(root.get("category").get("id"), filter.getCategoryId()));
            } else if (filter.getEffectiveCategorySlug() != null) {
                predicates.add(cb.equal(root.get("category").get("slug"), filter.getEffectiveCategorySlug()));
            }

            if (filter.getKeyword() != null && !filter.getKeyword().trim().isEmpty()) {
                String pattern = "%" + filter.getKeyword().trim().toLowerCase() + "%";
                predicates.add(cb.like(cb.lower(root.get("name")), pattern));
            }

            Expression<BigDecimal> effectivePrice = cb.<BigDecimal>selectCase()
                    .when(
                            cb.and(
                                    cb.isNotNull(root.get("discountPrice")),
                                    cb.greaterThan(root.get("discountPrice"), BigDecimal.ZERO)
                            ),
                            root.get("discountPrice")
                    )
                    .otherwise(root.get("price"));

            if (filter.getPriceRange() != null && !filter.getPriceRange().trim().isEmpty()) {
                String pr = filter.getPriceRange().trim().toLowerCase();
                switch (pr) {
                    case "lt50", "under50k", "under_50k", "duoi50k", "duoi_50k" ->
                        predicates.add(cb.lessThan(effectivePrice, BigDecimal.valueOf(50000)));
                    case "m100", "50k-100k", "50k_100k", "50-100", "50_100" -> {
                        predicates.add(cb.greaterThanOrEqualTo(effectivePrice, BigDecimal.valueOf(50000)));
                        predicates.add(cb.lessThanOrEqualTo(effectivePrice, BigDecimal.valueOf(100000)));
                    }
                    case "m200", "100k-200k", "100k_200k", "100-200", "100_200" -> {
                        predicates.add(cb.greaterThan(effectivePrice, BigDecimal.valueOf(100000)));
                        predicates.add(cb.lessThanOrEqualTo(effectivePrice, BigDecimal.valueOf(200000)));
                    }
                    case "gt200", "over200k", "over_200k", "tren200k", "tren_200k" ->
                        predicates.add(cb.greaterThan(effectivePrice, BigDecimal.valueOf(200000)));
                }
            }

            if (filter.getMinPrice() != null) {
                predicates.add(cb.greaterThanOrEqualTo(effectivePrice, filter.getMinPrice()));
            }
            if (filter.getMaxPrice() != null) {
                predicates.add(cb.lessThanOrEqualTo(effectivePrice, filter.getMaxPrice()));
            }

            if (filter.getRatingRange() != null && !filter.getRatingRange().trim().isEmpty()) {
                String rr = filter.getRatingRange().trim().toLowerCase();
                switch (rr) {
                    case "above4", "gt4", "gte4", "over4", "tren4", "tren_4" ->
                        predicates.add(cb.greaterThanOrEqualTo(root.get("avgRating"), BigDecimal.valueOf(4.0)));
                    case "3to4", "3-4", "3_4" -> {
                        predicates.add(cb.greaterThanOrEqualTo(root.get("avgRating"), BigDecimal.valueOf(3.0)));
                        predicates.add(cb.lessThanOrEqualTo(root.get("avgRating"), BigDecimal.valueOf(4.0)));
                    }
                    case "under3", "lt3", "lte3", "duoi3", "duoi_3" ->
                        predicates.add(cb.lessThan(root.get("avgRating"), BigDecimal.valueOf(3.0)));
                }
            }

            if (filter.getMinRating() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("avgRating"), BigDecimal.valueOf(filter.getMinRating())));
            }
            if (filter.getMaxRating() != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("avgRating"), BigDecimal.valueOf(filter.getMaxRating())));
            }

            if (Boolean.TRUE.equals(filter.getHasDiscount())) {
                predicates.add(cb.isNotNull(root.get("discountPrice")));
                predicates.add(cb.greaterThan(root.get("discountPrice"), BigDecimal.ZERO));
                predicates.add(cb.lessThan(root.get("discountPrice"), root.get("price")));
            }

            if (filter.getMinSoldCount() != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("soldCount"), filter.getMinSoldCount()));
            }
            if (Boolean.TRUE.equals(filter.getBestSeller())) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("soldCount"), 100));
            }

            if (query != null && query.getResultType() != Long.class && query.getResultType() != long.class) {
                if ("discountDesc".equalsIgnoreCase(filter.getSort()) || "discount".equalsIgnoreCase(filter.getSort())) {
                    Expression<BigDecimal> effectiveDiscount = cb.coalesce(root.get("discountPrice"), root.get("price"));
                    Expression<BigDecimal> discountDiff = cb.diff(root.get("price"), effectiveDiscount);
                    query.orderBy(cb.desc(discountDiff), cb.desc(root.get("id")));
                } else if ("priceAsc".equalsIgnoreCase(filter.getSort())) {
                    query.orderBy(cb.asc(effectivePrice), cb.asc(root.get("id")));
                } else if ("priceDesc".equalsIgnoreCase(filter.getSort())) {
                    query.orderBy(cb.desc(effectivePrice), cb.desc(root.get("id")));
                }
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };
    }
}
