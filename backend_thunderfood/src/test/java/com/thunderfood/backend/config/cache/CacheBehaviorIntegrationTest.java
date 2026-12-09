package com.thunderfood.backend.config.cache;

import com.thunderfood.backend.dto.category.CategoryRequest;
import com.thunderfood.backend.dto.category.CategoryResponse;
import com.thunderfood.backend.dto.common.PageResponse;
import com.thunderfood.backend.dto.order.PlaceOrderRequest;
import com.thunderfood.backend.dto.product.ProductDetailResponse;
import com.thunderfood.backend.dto.product.ProductFilterRequest;
import com.thunderfood.backend.dto.product.ProductListItemResponse;
import com.thunderfood.backend.entity.*;
import com.thunderfood.backend.integration.BaseIntegrationTest;
import com.thunderfood.backend.repository.CategoryRepository;
import com.thunderfood.backend.repository.ProductRepository;
import com.thunderfood.backend.service.CategoryService;
import com.thunderfood.backend.service.OrderService;
import com.thunderfood.backend.service.ProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.concurrent.ConcurrentMapCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@Import(CacheBehaviorIntegrationTest.TestCacheConfig.class)
class CacheBehaviorIntegrationTest extends BaseIntegrationTest {

    @TestConfiguration
    @EnableCaching
    static class TestCacheConfig {
        @Bean
        CacheManager cacheManager() {
            return new ConcurrentMapCacheManager(
                    CacheNames.CATEGORIES_ACTIVE,
                    CacheNames.BANNERS_ACTIVE,
                    CacheNames.WARDS_ACTIVE,
                    CacheNames.WARDS_DISTRICTS,
                    CacheNames.SETTINGS_MAP,
                    CacheNames.PRODUCTS_LIST,
                    CacheNames.PRODUCT_DETAIL_BY_ID,
                    CacheNames.PRODUCT_DETAIL_BY_SLUG
            );
        }
    }

    @Autowired
    private CacheManager cacheManager;

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private ProductService productService;

    @Autowired
    private OrderService orderService;

    @MockitoSpyBean
    private CategoryRepository categoryRepositorySpy;

    @MockitoSpyBean
    private ProductRepository productRepositorySpy;

    @BeforeEach
    void clearCachesAndSecurity() {
        SecurityContextHolder.clearContext();
        cacheManager.getCacheNames().forEach(name -> {
            Cache cache = cacheManager.getCache(name);
            if (cache != null) {
                cache.clear();
            }
        });
        clearInvocations(categoryRepositorySpy, productRepositorySpy);
    }

    @Test
    @DisplayName("Category cache hit lần 2 và tự động evict khi tạo danh mục mới")
    void categoryCacheHitAndEvict() {
        categoryRepository.save(Category.builder()
                .name("Món chính")
                .slug("mon-chinh")
                .isActive(true)
                .build());

        List<CategoryResponse> first = categoryService.getActiveCategories();
        List<CategoryResponse> second = categoryService.getActiveCategories();

        assertEquals(1, first.size());
        assertEquals(1, second.size());
        verify(categoryRepositorySpy, times(1)).findByIsActiveTrueOrderByIdAsc();

        CategoryRequest newCat = new CategoryRequest();
        newCat.setName("Đồ uống");
        newCat.setSlug("do-uong");
        newCat.setIsActive(true);
        categoryService.createCategory(newCat);

        List<CategoryResponse> afterCreate = categoryService.getActiveCategories();
        assertEquals(2, afterCreate.size());
        verify(categoryRepositorySpy, times(2)).findByIsActiveTrueOrderByIdAsc();
    }

    @Test
    @DisplayName("Product cache dùng chung catalog giữa các user nhưng tách biệt isFavorite/cartQuantity và evict khi đặt hàng")
    void productCacheIsolatesUserFieldsAndEvictsOnOrder() {
        Category cat = categoryRepository.save(Category.builder()
                .name("Cơm")
                .slug("com")
                .isActive(true)
                .build());

        Product product = productRepository.save(Product.builder()
                .category(cat)
                .name("Cơm Gà")
                .slug("com-ga")
                .price(new BigDecimal("45000.00"))
                .stockQuantity(10)
                .soldCount(5)
                .avgRating(new BigDecimal("4.5"))
                .isAvailable(true)
                .build());

        User userA = createUser("usera@test.com", "User A", "Pass123!", "0901111111", "CUSTOMER", "ACTIVE");
        User userB = createUser("userb@test.com", "User B", "Pass123!", "0902222222", "CUSTOMER", "ACTIVE");

        wishlistRepository.save(Wishlist.builder().user(userA).product(product).build());
        Cart cartA = cartRepository.save(Cart.builder().user(userA).build());
        cartItemRepository.save(CartItem.builder().cart(cartA).product(product).quantity(2).build());

        authenticateAs(userA);
        PageResponse<ProductListItemResponse> pageForA = productService.getProducts(ProductFilterRequest.builder().page(1).size(10).build());
        ProductDetailResponse detailForA = productService.getProductById(product.getId());

        assertTrue(pageForA.getContent().get(0).getIsFavorite());
        assertEquals(2, pageForA.getContent().get(0).getCartQuantity());
        assertTrue(detailForA.getIsFavorite());
        assertEquals(2, detailForA.getCartQuantity());

        authenticateAs(userB);
        PageResponse<ProductListItemResponse> pageForB = productService.getProducts(ProductFilterRequest.builder().page(1).size(10).build());
        ProductDetailResponse detailForB = productService.getProductById(product.getId());

        assertFalse(pageForB.getContent().get(0).getIsFavorite());
        assertEquals(0, pageForB.getContent().get(0).getCartQuantity());
        assertFalse(detailForB.getIsFavorite());
        assertEquals(0, detailForB.getCartQuantity());

        verify(productRepositorySpy, times(1)).findAll(any(Specification.class), any(Pageable.class));
        verify(productRepositorySpy, times(1)).findByIdAndIsAvailableTrue(product.getId());

        ServiceWard ward = serviceWardRepository.save(ServiceWard.builder()
                .wardName("Yên Lãng")
                .district("Đống Đa")
                .type("PHUONG")
                .shippingFee(new BigDecimal("15000.00"))
                .isActive(true)
                .build());

        Address addrA = addressRepository.save(Address.builder()
                .user(userA)
                .ward(ward)
                .receiverName("User A")
                .phone("0901111111")
                .detailAddress("12 Yên Lãng")
                .isDefault(true)
                .build());

        PlaceOrderRequest orderRequest = new PlaceOrderRequest();
        orderRequest.setAddressId(addrA.getId());
        orderRequest.setPaymentMethod("COD");
        orderService.placeOrder(userA.getId(), orderRequest);

        ProductDetailResponse afterOrder = productService.getProductById(product.getId());
        assertEquals(7, afterOrder.getSoldCount());
        verify(productRepositorySpy, times(2)).findByIdAndIsAvailableTrue(product.getId());
    }

    private void authenticateAs(User user) {
        com.thunderfood.backend.config.security.UserDetailsImpl principal =
                new com.thunderfood.backend.config.security.UserDetailsImpl(user);
        UsernamePasswordAuthenticationToken auth = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities());
        SecurityContextHolder.getContext().setAuthentication(auth);
    }
}
