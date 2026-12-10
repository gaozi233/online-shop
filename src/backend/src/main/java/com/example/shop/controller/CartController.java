package com.example.shop.controller;

import com.example.shop.common.ApiResponse;
import com.example.shop.dto.ShopDtos.CartAddRequest;
import com.example.shop.dto.ShopDtos.CartSummary;
import com.example.shop.dto.ShopDtos.CartUpdateRequest;
import com.example.shop.security.SessionUser;
import com.example.shop.service.CartService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ApiResponse<CartSummary> cart(HttpSession session) {
        return ApiResponse.ok(cartService.summary(SessionUser.id(session)));
    }

    @PostMapping("/items")
    public ApiResponse<CartSummary> add(@Valid @RequestBody CartAddRequest request, HttpSession session) {
        return ApiResponse.ok(cartService.add(SessionUser.id(session), request.productId(), request.quantity()));
    }

    @PutMapping("/items/{productId}")
    public ApiResponse<CartSummary> update(@PathVariable Integer productId,
                                           @Valid @RequestBody CartUpdateRequest request,
                                           HttpSession session) {
        return ApiResponse.ok(cartService.updateQuantity(SessionUser.id(session), productId, request.quantity()));
    }

    @DeleteMapping("/items/{productId}")
    public ApiResponse<CartSummary> remove(@PathVariable Integer productId, HttpSession session) {
        return ApiResponse.ok(cartService.remove(SessionUser.id(session), productId));
    }

    @DeleteMapping
    public ApiResponse<CartSummary> clear(HttpSession session) {
        return ApiResponse.ok(cartService.clear(SessionUser.id(session)));
    }
}
