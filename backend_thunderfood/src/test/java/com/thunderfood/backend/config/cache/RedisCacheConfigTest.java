package com.thunderfood.backend.config.cache;

import com.thunderfood.backend.dto.address.ServiceWardResponse;
import com.thunderfood.backend.dto.banner.BannerResponse;
import com.thunderfood.backend.dto.category.CategoryResponse;
import com.thunderfood.backend.dto.common.PaginationInfo;
import com.thunderfood.backend.dto.product.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.cache.Cache;
import org.springframework.cache.concurrent.ConcurrentMapCache;
import org.springframework.cache.interceptor.CacheErrorHandler;
import org.springframework.data.redis.serializer.RedisSerializer;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class RedisCacheConfigTest {

    private final RedisSerializer<Object> jsonSerializer = RedisSerializer.json();

    @Test
    @DisplayName("Redis JSON serializer tuần tự hóa và giải tuần tự hóa chuẩn các DTO được cache")
    @SuppressWarnings("unchecked")
    void jsonSerializerRoundTripAllCachedDtos() {
        ArrayList<CategoryResponse> categories = new ArrayList<>(List.of(
                CategoryResponse.builder().id(1).name("Món chính").slug("mon-chinh").description("Mô tả").build()
        ));
        ArrayList<CategoryResponse> restoredCategories = (ArrayList<CategoryResponse>) jsonSerializer.deserialize(jsonSerializer.serialize(categories));
        assertNotNull(restoredCategories);
        assertEquals(1, restoredCategories.size());
        assertEquals("mon-chinh", restoredCategories.get(0).getSlug());

        ArrayList<BannerResponse> banners = new ArrayList<>(List.of(
                BannerResponse.builder()
                        .id(10L)
                        .imageUrl("https://cdn.example.com/banner.jpg")
                        .linkUrl("/products")
                        .sortOrder(1)
                        .isActive(true)
                        .createdAt(LocalDateTime.of(2026, 12, 1, 10, 30))
                        .updatedAt(LocalDateTime.of(2026, 12, 2, 11, 0))
                        .build()
        ));
        ArrayList<BannerResponse> restoredBanners = (ArrayList<BannerResponse>) jsonSerializer.deserialize(jsonSerializer.serialize(banners));
        assertNotNull(restoredBanners);
        assertEquals(LocalDateTime.of(2026, 12, 1, 10, 30), restoredBanners.get(0).getCreatedAt());

        ArrayList<ServiceWardResponse> wards = new ArrayList<>(List.of(
                ServiceWardResponse.builder()
                        .id(2)
                        .wardName("Yên Lãng")
                        .district("Đống Đa")
                        .type("PHUONG")
                        .displayName("Phường Yên Lãng")
                        .shippingFee(new BigDecimal("20000.00"))
                        .isActive(true)
                        .build()
        ));
        ArrayList<ServiceWardResponse> restoredWards = (ArrayList<ServiceWardResponse>) jsonSerializer.deserialize(jsonSerializer.serialize(wards));
        assertNotNull(restoredWards);
        assertEquals(new BigDecimal("20000.00"), restoredWards.get(0).getShippingFee());

        Map<String, String> settings = new HashMap<>();
        settings.put("FREE_SHIPPING_THRESHOLD", "200000");
        Map<String, String> restoredSettings = (Map<String, String>) jsonSerializer.deserialize(jsonSerializer.serialize(settings));
        assertNotNull(restoredSettings);
        assertEquals("200000", restoredSettings.get("FREE_SHIPPING_THRESHOLD"));

        CachedProductCatalogPage productPage = CachedProductCatalogPage.builder()
                .content(new ArrayList<>(List.of(
                        CachedProductCatalogItem.builder()
                                .id(5L)
                                .name("Cơm tấm")
                                .slug("com-tam")
                                .categoryName("Món chính")
                                .price(new BigDecimal("45000"))
                                .ratingAverage(4.8)
                                .soldCount(120)
                                .soldCountDisplay("120+")
                                .inStock(true)
                                .build()
                )))
                .pagination(PaginationInfo.builder()
                        .page(1)
                        .size(15)
                        .totalElements(1)
                        .totalPages(1)
                        .hasNext(false)
                        .hasPrevious(false)
                        .build())
                .build();
        CachedProductCatalogPage restoredPage = (CachedProductCatalogPage) jsonSerializer.deserialize(jsonSerializer.serialize(productPage));
        assertNotNull(restoredPage);
        assertTrue(restoredPage.getContent().get(0).isInStock());
        assertEquals(new BigDecimal("45000"), restoredPage.getContent().get(0).getPrice());

        ProductDetailResponse detail = ProductDetailResponse.builder()
                .id(5L)
                .name("Cơm tấm")
                .slug("com-tam")
                .category(CategoryBriefDto.builder().id(1).name("Món chính").slug("mon-chinh").build())
                .badges(new ArrayList<>(List.of("Món chính", "Bán chạy")))
                .images(new ArrayList<>(List.of(ProductImageDto.builder().url("https://cdn.example.com/1.jpg").isMain(true).build())))
                .ratingAverage(4.8)
                .reviewCount(12L)
                .soldCount(120)
                .soldCountDisplay("120+")
                .price(new BigDecimal("45000"))
                .stockStatus(StockStatusDto.builder().code("IN_STOCK").label("Còn hàng").build())
                .delivery(DeliveryInfoDto.builder().estimateMinutes(30).freeShipThreshold(new BigDecimal("200000")).build())
                .highlights(new ArrayList<>(List.of("Nấu tươi khi có đơn")))
                .details(ProductDetailsDto.builder().prepTime("10 đến 15 phút").kitchenAddress("86 Hàng Bài").build())
                .isFavorite(false)
                .cartQuantity(0)
                .canPurchase(false)
                .build();
        ProductDetailResponse restoredDetail = (ProductDetailResponse) jsonSerializer.deserialize(jsonSerializer.serialize(detail));
        assertNotNull(restoredDetail);
        assertEquals("IN_STOCK", restoredDetail.getStockStatus().getCode());
        assertEquals("Cơm tấm", restoredDetail.getName());
    }

    @Test
    @DisplayName("CacheErrorHandler không ném exception khi Redis lỗi để fallback xuống DB")
    void cacheErrorHandlerSwallowsExceptionsGracefully() {
        RedisCacheConfig config = new RedisCacheConfig();
        CacheErrorHandler errorHandler = config.errorHandler();
        Cache dummyCache = new ConcurrentMapCache(CacheNames.PRODUCTS_LIST);
        RuntimeException redisDown = new RuntimeException("Unable to connect to Redis");

        assertDoesNotThrow(() -> errorHandler.handleCacheGetError(redisDown, dummyCache, "key1"));
        assertDoesNotThrow(() -> errorHandler.handleCachePutError(redisDown, dummyCache, "key1", "val"));
        assertDoesNotThrow(() -> errorHandler.handleCacheEvictError(redisDown, dummyCache, "key1"));
        assertDoesNotThrow(() -> errorHandler.handleCacheClearError(redisDown, dummyCache));
        assertDoesNotThrow(() -> errorHandler.handleCacheGetError(redisDown, null, "key1"));
    }
}
