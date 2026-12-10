package com.example.shop.common;

/**
 * 业务异常：message 会原样返回给前端，code 用来区分错误类型。
 */
public class BizException extends RuntimeException {

    private final int code;

    public BizException(int code, String message) {
        super(message);
        this.code = code;
    }

    public int getCode() {
        return code;
    }
}
