package com.example.shop.controller;

import com.example.shop.common.ApiResponse;
import com.example.shop.dto.AuthDtos.LoginRequest;
import com.example.shop.dto.AuthDtos.RegisterRequest;
import com.example.shop.dto.AuthDtos.UserVO;
import com.example.shop.entity.User;
import com.example.shop.security.AuthInterceptor;
import com.example.shop.security.SessionUser;
import com.example.shop.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/register")
    public ApiResponse<UserVO> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        User user = authService.register(request);
        bindSession(http, user);
        return ApiResponse.ok(toVO(user));
    }

    @PostMapping("/auth/login")
    public ApiResponse<UserVO> login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        User user = authService.login(request.username(), request.password());
        bindSession(http, user);
        return ApiResponse.ok(toVO(user));
    }

    @PostMapping("/auth/logout")
    public ApiResponse<Void> logout(HttpServletRequest http) {
        HttpSession session = http.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        return ApiResponse.ok();
    }

    @GetMapping("/user/me")
    public ApiResponse<UserVO> me(HttpSession session) {
        Integer uid = SessionUser.id(session);
        User user = uid == null ? null : authService.findById(uid);
        return ApiResponse.ok(user == null ? null : toVO(user));
    }

    private void bindSession(HttpServletRequest http, User user) {
        HttpSession session = http.getSession(true);
        session.setAttribute(AuthInterceptor.SESSION_UID, user.getId());
        session.setAttribute(AuthInterceptor.SESSION_ROLE, user.getRole());
        session.setAttribute(AuthInterceptor.SESSION_NICKNAME, user.getNickname());
    }

    private UserVO toVO(User user) {
        return new UserVO(user.getId(), user.getUsername(), user.getNickname(), user.getEmail(), user.getRole());
    }
}
