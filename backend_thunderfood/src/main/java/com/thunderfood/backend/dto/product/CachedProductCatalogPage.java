package com.thunderfood.backend.dto.product;

import com.thunderfood.backend.dto.common.PaginationInfo;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

/**
 * Trang kết quả danh sách sản phẩm công khai dùng để lưu Redis Cache.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CachedProductCatalogPage {
    private List<CachedProductCatalogItem> content;
    private PaginationInfo pagination;
}
