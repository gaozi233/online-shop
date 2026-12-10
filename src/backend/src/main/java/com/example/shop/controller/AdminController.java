package com.example.shop.controller;

import com.example.shop.common.ApiResponse;
import com.example.shop.common.PageResult;
import com.example.shop.dto.ShopDtos.ProductRequest;
import com.example.shop.entity.Order;
import com.example.shop.entity.Product;
import com.example.shop.service.AdminProductService;
import com.example.shop.service.OrderService;
import com.example.shop.service.StatsService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * 管理端：商品目录 / 订单管理 / 销售统计
 * 访问 /api/admin/** 需要 role = 1（见 AuthInterceptor）
 */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminProductService productService;
    private final OrderService orderService;
    private final StatsService statsService;

    public AdminController(AdminProductService productService,
                           OrderService orderService,
                           StatsService statsService) {
        this.productService = productService;
        this.orderService = orderService;
        this.statsService = statsService;
    }

    /* ---------------- 商品目录 ---------------- */

    @GetMapping("/products")
    public ApiResponse<PageResult<Product>> products(@RequestParam(required = false) String keyword,
                                                     @RequestParam(required = false) Integer status,
                                                     @RequestParam(defaultValue = "1") int page,
                                                     @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(productService.list(keyword, status, page, size));
    }

    @PostMapping("/products")
    public ApiResponse<Product> createProduct(@Valid @RequestBody ProductRequest request) {
        return ApiResponse.ok(productService.create(request));
    }

    @PutMapping("/products/{id}")
    public ApiResponse<Product> updateProduct(@PathVariable Integer id,
                                              @Valid @RequestBody ProductRequest request) {
        return ApiResponse.ok(productService.update(id, request));
    }

    @PutMapping("/products/{id}/status")
    public ApiResponse<Product> updateStatus(@PathVariable Integer id, @RequestParam Integer status) {
        return ApiResponse.ok(productService.updateStatus(id, status));
    }

    @DeleteMapping("/products/{id}")
    public ApiResponse<Void> deleteProduct(@PathVariable Integer id) {
        productService.delete(id);
        return ApiResponse.ok();
    }

    /* ---------------- 订单 ---------------- */

    @GetMapping("/orders")
    public ApiResponse<PageResult<Order>> orders(@RequestParam(required = false) Integer status,
                                                 @RequestParam(required = false) String keyword,
                                                 @RequestParam(required = false) String from,
                                                 @RequestParam(required = false) String to,
                                                 @RequestParam(defaultValue = "1") int page,
                                                 @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.ok(orderService.adminList(status, keyword, startOf(from), endExclusive(to), page, size));
    }

    @PostMapping("/orders/{orderNo}/ship")
    public ApiResponse<Order> ship(@PathVariable String orderNo) {
        return ApiResponse.ok(orderService.ship(orderNo));
    }

    @GetMapping("/orders/{orderNo}")
    public ApiResponse<Order> orderDetail(@PathVariable String orderNo) {
        return ApiResponse.ok(orderService.adminDetail(orderNo));
    }

    /* ---------------- 统计 ---------------- */

    @GetMapping("/stats/summary")
    public ApiResponse<Map<String, Object>> summary(@RequestParam(required = false) String from,
                                                    @RequestParam(required = false) String to) {
        return ApiResponse.ok(statsService.summary(startOf(from), endExclusive(to)));
    }

    @GetMapping("/stats/daily")
    public ApiResponse<List<Map<String, Object>>> daily(@RequestParam(required = false) String from,
                                                        @RequestParam(required = false) String to) {
        return ApiResponse.ok(statsService.daily(startOf(from), endExclusive(to)));
    }

    @GetMapping("/stats/top-products")
    public ApiResponse<List<Map<String, Object>>> topProducts(@RequestParam(required = false) String from,
                                                              @RequestParam(required = false) String to,
                                                              @RequestParam(defaultValue = "10") int limit) {
        return ApiResponse.ok(statsService.topProducts(startOf(from), endExclusive(to), limit));
    }

    /** 默认最近 7 天（含今天） */
    private LocalDateTime startOf(String date) {
        return (date == null || date.isBlank())
                ? LocalDate.now().minusDays(6).atStartOfDay()
                : LocalDate.parse(date).atStartOfDay();
    }

    private LocalDateTime endExclusive(String date) {
        return (date == null || date.isBlank())
                ? LocalDate.now().plusDays(1).atStartOfDay()
                : LocalDate.parse(date).plusDays(1).atStartOfDay();
    }
}
