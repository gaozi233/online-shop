package com.example.shop.security;

import jakarta.servlet.http.HttpSession;

public final class SessionUser {

    private SessionUser() {
    }

    public static Integer id(HttpSession session) {
        if (session == null) {
            return null;
        }
        Object value = session.getAttribute(AuthInterceptor.SESSION_UID);
        return value == null ? null : (Integer) value;
    }
}
