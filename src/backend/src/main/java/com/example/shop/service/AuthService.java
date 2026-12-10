package com.example.shop.service;

import com.example.shop.common.BizException;
import com.example.shop.dto.AuthDtos.RegisterRequest;
import com.example.shop.entity.User;
import com.example.shop.mapper.UserMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    public AuthService(UserMapper userMapper, PasswordEncoder passwordEncoder) {
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
    }

    public User register(RegisterRequest request) {
        if (userMapper.countByUsername(request.username()) > 0) {
            throw new BizException(40001, "用户名已存在");
        }
        if (userMapper.countByEmail(request.email()) > 0) {
            throw new BizException(40002, "邮箱已被注册");
        }

        User user = new User();
        user.setUsername(request.username());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setEmail(request.email());
        user.setNickname(request.nickname() == null || request.nickname().isBlank()
                ? request.username() : request.nickname());
        user.setRole(0);
        user.setStatus(1);
        userMapper.insert(user);
        return user;
    }

    public User login(String account, String password) {
        User user = userMapper.findByAccount(account);
        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new BizException(40101, "用户名或密码错误");
        }
        if (user.getStatus() == null || user.getStatus() != 1) {
            throw new BizException(40302, "账号已被禁用");
        }
        return user;
    }

    public User findById(Integer id) {
        return userMapper.findById(id);
    }
}
