package com.example.shop.config;

import com.example.shop.service.OrderService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * 每分钟扫一次超时未支付订单（30 分钟），关闭并回补库存。
 */
@Component
public class OrderScheduler {

    private static final Logger log = LoggerFactory.getLogger(OrderScheduler.class);
    private static final int CLOSE_AFTER_MINUTES = 30;

    private final OrderService orderService;

    public OrderScheduler(OrderService orderService) {
        this.orderService = orderService;
    }

    @Scheduled(initialDelay = 30_000, fixedDelay = 60_000)
    public void closeExpiredOrders() {
        try {
            int closed = orderService.closeExpiredOrders(CLOSE_AFTER_MINUTES);
            if (closed > 0) {
                log.info("自动关闭超时未支付订单 {} 笔", closed);
            }
        } catch (Exception e) {
            log.warn("关闭超时订单失败：{}", e.getMessage());
        }
    }
}
