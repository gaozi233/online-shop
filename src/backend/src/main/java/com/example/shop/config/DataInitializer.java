package com.example.shop.config;

import com.example.shop.entity.User;
import com.example.shop.mapper.UserMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * 首次启动时准备两个演示账号：
 *   guest / Guest@123456   顾客
 *   admin / Admin@123456   管理员
 * 数据库连不上时只打日志，不影响服务启动（/api/health 仍可用）。
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserMapper userMapper, PasswordEncoder passwordEncoder) {
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        try {
            ensure("guest", "Guest@123456", "guest@example.com", "游客同学", 0);
            ensure("admin", "Admin@123456", "admin@example.com", "销售管理员", 1);
        } catch (Exception e) {
            log.warn("初始化演示账号失败（数据库可能还没起来）：{}", e.getMessage());
        }
    }

    private void ensure(String username, String rawPassword, String email, String nickname, int role) {
        if (userMapper.countByUsername(username) > 0) {
            return;
        }
        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setEmail(email);
        user.setNickname(nickname);
        user.setRole(role);
        user.setStatus(1);
        userMapper.insert(user);
        log.info("已创建演示账号 {}", username);
    }
}
