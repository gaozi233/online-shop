package com.example.shop.service;

import com.example.shop.common.BizException;
import com.example.shop.common.PageResult;
import com.example.shop.entity.Category;
import com.example.shop.entity.Product;
import com.example.shop.mapper.CategoryMapper;
import com.example.shop.mapper.ProductMapper;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class CatalogService {

    private static final Set<String> SORTS = Set.of("price_asc", "price_desc", "sales");

    private final CategoryMapper categoryMapper;
    private final ProductMapper productMapper;

    public CatalogService(CategoryMapper categoryMapper, ProductMapper productMapper) {
        this.categoryMapper = categoryMapper;
        this.productMapper = productMapper;
    }

    public List<Category> categories() {
        return categoryMapper.findAll();
    }

    public PageResult<Product> products(String keyword, Integer categoryId, String sort, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        // Set.of(...).contains(null) 会抛 NPE，必须先判空
        String safeSort = (sort != null && SORTS.contains(sort)) ? sort : "default";

        long total = productMapper.count(keyword, categoryId);
        List<Product> records = total == 0
                ? List.of()
                : productMapper.search(keyword, categoryId, safeSort, (safePage - 1) * safeSize, safeSize);

        return new PageResult<>(records, total, safePage, safeSize);
    }

    public Product product(Integer id) {
        Product product = productMapper.findById(id);
        if (product == null) {
            throw new BizException(40401, "商品不存在或已下架");
        }
        return product;
    }
}
