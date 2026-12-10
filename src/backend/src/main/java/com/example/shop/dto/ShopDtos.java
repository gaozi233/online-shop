package com.example.shop.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class ShopDtos {

    public record CartAddRequest(
            @NotNull(message = "缺少商品 id") Integer productId,
            @Min(value = 1, message = "数量至少 1 件")
            @Max(value = 99, message = "单次最多 99 件") Integer quantity) {
    }

    public record CartUpdateRequest(
            @NotNull(message = "缺少数量")
            @Min(value = 1, message = "数量至少 1 件")
            @Max(value = 99, message = "数量最多 99 件") Integer quantity) {
    }

    public record OrderCreateRequest(
            @NotBlank(message = "请填写收货人") @Size(max = 32, message = "收货人太长") String receiverName,
            @NotBlank(message = "请填写手机号")
            @Pattern(regexp = "^1[3-9]\\d{9}$", message = "手机号格式不对") String receiverPhone,
            @NotBlank(message = "请填写收货地址") @Size(max = 255, message = "地址太长") String receiverAddress,
            @Size(max = 255, message = "备注太长") String remark) {
    }

    public record ProductRequest(
            @NotNull(message = "请选择分类") Integer categoryId,
            @NotBlank(message = "请填写商品名") @Size(max = 128, message = "商品名太长") String name,
            @Size(max = 255, message = "卖点太长") String subtitle,
            @NotNull(message = "请填写价格") @Min(value = 0, message = "价格不能为负") BigDecimal price,
            @NotNull(message = "请填写库存") @Min(value = 0, message = "库存不能为负") Integer stock,
            @Size(max = 16) String emoji,
            Integer hue,
            @Size(max = 255) String image,
            String description,
            Integer status) {
    }

    public record CartSummary(java.util.List<com.example.shop.entity.CartItem> items,
                              int count,
                              BigDecimal amount) {
    }
}
