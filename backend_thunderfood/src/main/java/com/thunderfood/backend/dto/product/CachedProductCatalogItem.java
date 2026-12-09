package com.thunderfood.backend.dto.product;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Snapshot công khai của một món ăn trong danh sách sản phẩm dùng để lưu Redis Cache
 * (không chứa dữ liệu cá nhân hóa theo người dùng).
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CachedProductCatalogItem {
    private Long id;
    private String name;
    private String slug;
    private String categoryName;
    private String thumbnailUrl;
    private BigDecimal price;
    private BigDecimal originalPrice;
    private Double ratingAverage;
    private Integer soldCount;
    private String soldCountDisplay;
    private boolean inStock;
}
