package com.example.shop.service;

import com.example.shop.common.BizException;
import com.example.shop.common.PageResult;
import com.example.shop.dto.ShopDtos.ProductRequest;
import com.example.shop.entity.Product;
import com.example.shop.mapper.ProductMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminProductService {

    private final ProductMapper productMapper;

    public AdminProductService(ProductMapper productMapper) {
        this.productMapper = productMapper;
    }

    public PageResult<Product> list(String keyword, Integer status, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        long total = productMapper.adminCount(keyword, status);
        List<Product> records = total == 0
                ? List.of()
                : productMapper.adminSearch(keyword, status, (safePage - 1) * safeSize, safeSize);
        return new PageResult<>(records, total, safePage, safeSize);
    }

    public Product create(ProductRequest request) {
        Product product = new Product();
        apply(product, request);
        product.setStatus(request.status() == null ? 1 : request.status());
        productMapper.insert(product);
        return productMapper.findByIdAny(product.getId());
    }

    public Product update(Integer id, ProductRequest request) {
        Product exists = productMapper.findByIdAny(id);
        if (exists == null) {
            throw new BizException(40401, "商品不存在");
        }
        Product product = new Product();
        product.setId(id);
        apply(product, request);
        product.setStatus(request.status());
        productMapper.update(product);
        return productMapper.findByIdAny(id);
    }

    public Product updateStatus(Integer id, Integer status) {
        if (status == null || (status != 0 && status != 1)) {
            throw new BizException(40010, "状态只能是 0 或 1");
        }
        if (productMapper.updateStatus(id, status) == 0) {
            throw new BizException(40401, "商品不存在");
        }
        return productMapper.findByIdAny(id);
    }

    public void delete(Integer id) {
        if (productMapper.softDelete(id) == 0) {
            throw new BizException(40401, "商品不存在或已删除");
        }
    }

    private void apply(Product product, ProductRequest request) {
        product.setCategoryId(request.categoryId());
        product.setName(request.name());
        product.setSubtitle(request.subtitle());
        product.setPrice(request.price());
        product.setStock(request.stock());
        product.setEmoji(request.emoji());
        product.setHue(request.hue() == null ? 210 : request.hue());
        product.setImage(request.image());
        product.setDescription(request.description());
    }
}
