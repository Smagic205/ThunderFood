package com.thunderfood.backend.service.impl;

import com.thunderfood.backend.config.cache.CacheNames;
import com.thunderfood.backend.dto.category.CategoryAdminResponse;
import com.thunderfood.backend.dto.category.CategoryRequest;
import com.thunderfood.backend.dto.category.CategoryResponse;
import com.thunderfood.backend.entity.Category;
import com.thunderfood.backend.exception.ConflictException;
import com.thunderfood.backend.exception.ResourceNotFoundException;
import com.thunderfood.backend.repository.CartItemRepository;
import com.thunderfood.backend.repository.CategoryRepository;
import com.thunderfood.backend.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;
    private final CartItemRepository cartItemRepository;

    @Override
    @Transactional(readOnly = true)
    @Cacheable(cacheNames = CacheNames.CATEGORIES_ACTIVE, key = "'all'")
    public List<CategoryResponse> getActiveCategories() {
        return categoryRepository.findByIsActiveTrueOrderByIdAsc()
                .stream()
                .map(CategoryResponse::fromEntity)
                .collect(Collectors.toCollection(ArrayList::new));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CategoryAdminResponse> getAllCategoriesForAdmin() {
        return categoryRepository.findAllByOrderByIdAsc()
                .stream()
                .map(CategoryAdminResponse::fromEntity)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CategoryAdminResponse getCategoryById(Integer id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));
        return CategoryAdminResponse.fromEntity(category);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.CATEGORIES_ACTIVE, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true)
    })
    public CategoryAdminResponse createCategory(CategoryRequest request) {
        String slug = request.getSlug().trim();
        if (categoryRepository.existsBySlug(slug)) {
            throw new ConflictException("Slug '" + slug + "' đã tồn tại, vui lòng chọn slug khác");
        }

        Category category = Category.builder()
                .name(request.getName().trim())
                .slug(slug)
                .description(request.getDescription())
                .isActive(request.getIsActive() != null ? request.getIsActive() : true)
                .build();

        Category saved = categoryRepository.save(category);
        return CategoryAdminResponse.fromEntity(saved);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.CATEGORIES_ACTIVE, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public CategoryAdminResponse updateCategory(Integer id, CategoryRequest request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));

        String slug = request.getSlug().trim();
        if (categoryRepository.existsBySlugAndIdNot(slug, id)) {
            throw new ConflictException("Slug '" + slug + "' đã tồn tại trên một danh mục khác");
        }

        category.setName(request.getName().trim());
        category.setSlug(slug);
        category.setDescription(request.getDescription());
        if (request.getIsActive() != null) {
            category.setIsActive(request.getIsActive());
        }

        Category updated = categoryRepository.save(category);
        return CategoryAdminResponse.fromEntity(updated);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(cacheNames = CacheNames.CATEGORIES_ACTIVE, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCTS_LIST, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_ID, allEntries = true),
            @CacheEvict(cacheNames = CacheNames.PRODUCT_DETAIL_BY_SLUG, allEntries = true)
    })
    public void deleteCategory(Integer id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục với ID: " + id));

        // Xóa mềm: Chuyển isActive sang false và dọn các món thuộc danh mục khỏi giỏ hàng
        category.setIsActive(false);
        categoryRepository.save(category);
        cartItemRepository.deleteByProductCategoryId(id);
    }
}
