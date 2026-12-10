package com.example.shop.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class AuthDtos {

    public record LoginRequest(
            @NotBlank(message = "请输入用户名") String username,
            @NotBlank(message = "请输入密码") String password) {
    }

    public record RegisterRequest(
            @NotBlank(message = "请输入用户名")
            @Size(min = 4, max = 32, message = "用户名 4–32 位") String username,
            @NotBlank(message = "请输入密码")
            @Size(min = 6, max = 64, message = "密码至少 6 位") String password,
            @NotBlank(message = "请输入邮箱")
            @Email(message = "邮箱格式不对") String email,
            String nickname) {
    }

    public record UserVO(Integer id, String username, String nickname, String email, Integer role) {
    }
}
