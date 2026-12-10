package com.example.shop.service;

import com.example.shop.mapper.OrderMapper;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class StatsService {

    private final OrderMapper orderMapper;

    public StatsService(OrderMapper orderMapper) {
        this.orderMapper = orderMapper;
    }

    public Map<String, Object> summary(LocalDateTime from, LocalDateTime to) {
        return orderMapper.statsSummary(from, to);
    }

    public List<Map<String, Object>> daily(LocalDateTime from, LocalDateTime to) {
        return orderMapper.statsDaily(from, to);
    }

    public List<Map<String, Object>> topProducts(LocalDateTime from, LocalDateTime to, int limit) {
        return orderMapper.topProducts(from, to, Math.min(50, Math.max(1, limit)));
    }
}
