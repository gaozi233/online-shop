package com.example.shop.controller;

import com.example.shop.common.ApiResponse;
import com.example.shop.common.PageResult;
import com.example.shop.entity.Category;
import com.example.shop.entity.Product;
import com.example.shop.service.CatalogService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/categories")
    public ApiResponse<List<Category>> categories() {
        return ApiResponse.ok(catalogService.categories());
    }

    @GetMapping("/products")
    public ApiResponse<PageResult<Product>> products(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer categoryId,
            @RequestParam(required = false) String sort,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "12") int size) {
        return ApiResponse.ok(catalogService.products(keyword, categoryId, sort, page, size));
    }

    @GetMapping("/products/{id}")
    public ApiResponse<Product> product(@PathVariable Integer id) {
        return ApiResponse.ok(catalogService.product(id));
    }
}
