package com.example.shop.mapper;

import com.example.shop.entity.Product;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface ProductMapper {

    /* ---------------- 前台 ---------------- */
    List<Product> search(@Param("keyword") String keyword,
                         @Param("categoryId") Integer categoryId,
                         @Param("sort") String sort,
                         @Param("offset") int offset,
                         @Param("size") int size);

    long count(@Param("keyword") String keyword,
               @Param("categoryId") Integer categoryId);

    /** 前台：只返回上架且未删除的商品 */
    Product findById(@Param("id") Integer id);

    /** 管理端：下架商品也要能查到 */
    Product findByIdAny(@Param("id") Integer id);

    /* ---------------- 管理端 ---------------- */
    List<Product> adminSearch(@Param("keyword") String keyword,
                              @Param("status") Integer status,
                              @Param("offset") int offset,
                              @Param("size") int size);

    long adminCount(@Param("keyword") String keyword, @Param("status") Integer status);

    int insert(Product product);

    int update(Product product);

    int updateStatus(@Param("id") Integer id, @Param("status") Integer status);

    int softDelete(@Param("id") Integer id);

    /* ---------------- 库存 / 销量 ---------------- */
    int deductStock(@Param("id") Integer id, @Param("quantity") Integer quantity);

    int restoreStock(@Param("id") Integer id, @Param("quantity") Integer quantity);

    int increaseSales(@Param("id") Integer id, @Param("quantity") Integer quantity);
}
