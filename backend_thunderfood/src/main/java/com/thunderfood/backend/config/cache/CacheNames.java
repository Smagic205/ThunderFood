package com.thunderfood.backend.config.cache;

/**
 * Tên các vùng cache Redis dùng chung trong toàn bộ ứng dụng.
 */
public final class CacheNames {

    public static final String CATEGORIES_ACTIVE = "categories:active";
    public static final String BANNERS_ACTIVE = "banners:active";
    public static final String WARDS_ACTIVE = "wards:active";
    public static final String WARDS_DISTRICTS = "wards:districts";
    public static final String SETTINGS_MAP = "settings:map";
    public static final String PRODUCTS_LIST = "products:list";
    public static final String PRODUCT_DETAIL_BY_ID = "products:detail:id";
    public static final String PRODUCT_DETAIL_BY_SLUG = "products:detail:slug";

    private CacheNames() {
    }
}
