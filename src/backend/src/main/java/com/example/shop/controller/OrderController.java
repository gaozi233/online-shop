package com.example.shop.controller;

import com.example.shop.common.ApiResponse;
import com.example.shop.common.PageResult;
import com.example.shop.dto.ShopDtos.OrderCreateRequest;
import com.example.shop.entity.Order;
import com.example.shop.security.SessionUser;
import com.example.shop.service.OrderService;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping
    public ApiResponse<Order> create(@Valid @RequestBody OrderCreateRequest request, HttpSession session) {
        return ApiResponse.ok(orderService.create(SessionUser.id(session), request));
    }

    @GetMapping
    public ApiResponse<PageResult<Order>> list(@RequestParam(required = false) Integer status,
                                               @RequestParam(defaultValue = "1") int page,
                                               @RequestParam(defaultValue = "10") int size,
                                               HttpSession session) {
        return ApiResponse.ok(orderService.list(SessionUser.id(session), status, page, size));
    }

    @GetMapping("/{orderNo}")
    public ApiResponse<Order> detail(@PathVariable String orderNo, HttpSession session) {
        return ApiResponse.ok(orderService.detail(SessionUser.id(session), orderNo));
    }

    @PostMapping("/{orderNo}/pay")
    public ApiResponse<Order> pay(@PathVariable String orderNo, HttpSession session) {
        return ApiResponse.ok(orderService.pay(SessionUser.id(session), orderNo));
    }

    @PostMapping("/{orderNo}/cancel")
    public ApiResponse<Order> cancel(@PathVariable String orderNo, HttpSession session) {
        return ApiResponse.ok(orderService.cancel(SessionUser.id(session), orderNo));
    }

    @PostMapping("/{orderNo}/finish")
    public ApiResponse<Order> finish(@PathVariable String orderNo, HttpSession session) {
        return ApiResponse.ok(orderService.finish(SessionUser.id(session), orderNo));
    }
}
