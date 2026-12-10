package com.example.shop.mapper;

import com.example.shop.entity.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

@Mapper
public interface UserMapper {

    User findByAccount(@Param("account") String account);

    User findById(@Param("id") Integer id);

    int countByUsername(@Param("username") String username);

    int countByEmail(@Param("email") String email);

    int insert(User user);
}
