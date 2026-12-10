package com.example.shop.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;

/**
 * 登录拦截：白名单之外的 /api/** 都需要 session 里的 uid。
 * 管理员接口要求 role = 1。
 */
@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String SESSION_UID = "uid";
    public static final String SESSION_ROLE = "role";
    public static final String SESSION_NICKNAME = "nickname";

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler)
            throws IOException {

        String uri = request.getRequestURI();

        if (!uri.startsWith("/api/") || isWhitelisted(uri)) {
            return true;
        }

        HttpSession session = request.getSession(false);
        Object uid = session == null ? null : session.getAttribute(SESSION_UID);
        if (uid == null) {
            write(response, 40100, "请先登录");
            return false;
        }

        if (uri.startsWith("/api/admin/") && !Integer.valueOf(1).equals(session.getAttribute(SESSION_ROLE))) {
            write(response, 40301, "没有管理员权限");
            return false;
        }

        return true;
    }

    private boolean isWhitelisted(String uri) {
        return uri.equals("/api/health")
                || uri.equals("/api/auth/login")
                || uri.equals("/api/auth/register")
                || uri.startsWith("/api/products")
                || uri.equals("/api/categories");
    }

    private void write(HttpServletResponse response, int code, String message) throws IOException {
        response.setStatus(HttpServletResponse.SC_OK);
        response.setContentType("application/json;charset=UTF-8");
        response.getWriter().write("{\"code\":" + code + ",\"message\":\"" + message + "\",\"data\":null}");
    }
}
