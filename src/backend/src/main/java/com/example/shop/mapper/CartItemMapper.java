package com.example.shop.mapper;

import com.example.shop.entity.CartItem;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface CartItemMapper {

    List<CartItem> listByUser(@Param("userId") Integer userId);

    Integer findQuantity(@Param("userId") Integer userId, @Param("productId") Integer productId);

    int insert(@Param("userId") Integer userId,
               @Param("productId") Integer productId,
               @Param("quantity") Integer quantity);

    int updateQuantity(@Param("userId") Integer userId,
                       @Param("productId") Integer productId,
                       @Param("quantity") Integer quantity);

    int delete(@Param("userId") Integer userId, @Param("productId") Integer productId);

    int clear(@Param("userId") Integer userId);
}
