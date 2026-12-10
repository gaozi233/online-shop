package com.example.shop.service;

import com.example.shop.common.BizException;
import com.example.shop.dto.ShopDtos.CartSummary;
import com.example.shop.entity.CartItem;
import com.example.shop.entity.Product;
import com.example.shop.mapper.CartItemMapper;
import com.example.shop.mapper.ProductMapper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {

    private final CartItemMapper cartItemMapper;
    private final ProductMapper productMapper;

    public CartService(CartItemMapper cartItemMapper, ProductMapper productMapper) {
        this.cartItemMapper = cartItemMapper;
        this.productMapper = productMapper;
    }

    public CartSummary summary(Integer userId) {
        List<CartItem> items = cartItemMapper.listByUser(userId);
        int count = items.stream().mapToInt(CartItem::getQuantity).sum();
        BigDecimal amount = items.stream()
                .map(CartItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartSummary(items, count, amount);
    }

    public CartSummary add(Integer userId, Integer productId, Integer quantity) {
        Product product = productMapper.findById(productId);
        if (product == null) {
            throw new BizException(40401, "商品不存在或已下架");
        }
        if (product.getStock() == null || product.getStock() <= 0) {
            throw new BizException(40003, "商品暂时缺货");
        }

        int limit = Math.min(99, product.getStock());
        Integer current = cartItemMapper.findQuantity(userId, productId);
        int next = (current == null ? 0 : current) + quantity;
        if (next > limit) {
            throw new BizException(40003, "库存不足，最多可买 " + limit + " 件");
        }

        if (current == null) {
            cartItemMapper.insert(userId, productId, next);
        } else {
            cartItemMapper.updateQuantity(userId, productId, next);
        }
        return summary(userId);
    }

    public CartSummary updateQuantity(Integer userId, Integer productId, Integer quantity) {
        Product product = productMapper.findById(productId);
        if (product == null) {
            throw new BizException(40401, "商品不存在或已下架");
        }
        int limit = Math.min(99, product.getStock() == null ? 0 : product.getStock());
        if (quantity > limit) {
            throw new BizException(40003, "库存不足，最多可买 " + limit + " 件");
        }
        int affected = cartItemMapper.updateQuantity(userId, productId, quantity);
        if (affected == 0) {
            throw new BizException(40402, "购物车里没有这件商品");
        }
        return summary(userId);
    }

    public CartSummary remove(Integer userId, Integer productId) {
        cartItemMapper.delete(userId, productId);
        return summary(userId);
    }

    public CartSummary clear(Integer userId) {
        cartItemMapper.clear(userId);
        return summary(userId);
    }
}
