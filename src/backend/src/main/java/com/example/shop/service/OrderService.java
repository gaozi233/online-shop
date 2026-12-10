package com.example.shop.service;

import com.example.shop.common.BizException;
import com.example.shop.common.PageResult;
import com.example.shop.dto.ShopDtos.OrderCreateRequest;
import com.example.shop.entity.CartItem;
import com.example.shop.entity.Order;
import com.example.shop.entity.OrderItem;
import com.example.shop.mapper.CartItemMapper;
import com.example.shop.mapper.OrderItemMapper;
import com.example.shop.mapper.OrderMapper;
import com.example.shop.mapper.ProductMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class OrderService {

    private static final DateTimeFormatter NO_FORMAT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final OrderMapper orderMapper;
    private final OrderItemMapper orderItemMapper;
    private final CartItemMapper cartItemMapper;
    private final ProductMapper productMapper;

    public OrderService(OrderMapper orderMapper,
                        OrderItemMapper orderItemMapper,
                        CartItemMapper cartItemMapper,
                        ProductMapper productMapper) {
        this.orderMapper = orderMapper;
        this.orderItemMapper = orderItemMapper;
        this.cartItemMapper = cartItemMapper;
        this.productMapper = productMapper;
    }

    /** 下单：扣库存 + 落单 + 清购物车，全程一个事务 */
    @Transactional(rollbackFor = Exception.class)
    public Order create(Integer userId, OrderCreateRequest request) {
        List<CartItem> cartItems = cartItemMapper.listByUser(userId);
        if (cartItems.isEmpty()) {
            throw new BizException(40004, "购物车是空的");
        }

        // 按 productId 升序扣减，固定加锁顺序，降低死锁概率
        cartItems.sort(Comparator.comparing(CartItem::getProductId));

        BigDecimal total = BigDecimal.ZERO;
        List<OrderItem> details = new ArrayList<>();

        for (CartItem item : cartItems) {
            int affected = productMapper.deductStock(item.getProductId(), item.getQuantity());
            if (affected == 0) {
                throw new BizException(40005, "库存不足：" + item.getName());
            }
            BigDecimal subtotal = item.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            total = total.add(subtotal);

            OrderItem detail = new OrderItem();
            detail.setProductId(item.getProductId());
            detail.setProductName(item.getName());
            detail.setEmoji(item.getEmoji());
            detail.setPrice(item.getPrice());
            detail.setQuantity(item.getQuantity());
            detail.setSubtotal(subtotal);
            details.add(detail);
        }

        Order order = new Order();
        order.setOrderNo(nextOrderNo());
        order.setUserId(userId);
        order.setTotalAmount(total);
        order.setStatus(10);
        order.setReceiverName(request.receiverName());
        order.setReceiverPhone(request.receiverPhone());
        order.setReceiverAddress(request.receiverAddress());
        order.setRemark(request.remark());
        orderMapper.insert(order);

        details.forEach(detail -> detail.setOrderId(order.getId()));
        orderItemMapper.batchInsert(details);

        cartItemMapper.clear(userId);

        order.setItems(details);
        return order;
    }

    public PageResult<Order> list(Integer userId, Integer status, int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        long total = orderMapper.countByUser(userId, status);
        List<Order> records = total == 0
                ? List.of()
                : orderMapper.listByUser(userId, status, (safePage - 1) * safeSize, safeSize);
        records.forEach(o -> o.setItems(orderItemMapper.listByOrder(o.getId())));
        return new PageResult<>(records, total, safePage, safeSize);
    }

    public Order detail(Integer userId, String orderNo) {
        Order order = orderMapper.findByNo(orderNo);
        if (order == null || !order.getUserId().equals(userId)) {
            throw new BizException(40403, "订单不存在");
        }
        order.setItems(orderItemMapper.listByOrder(order.getId()));
        return order;
    }

    /** 模拟支付：待支付 → 已支付，并累加销量 */
    @Transactional(rollbackFor = Exception.class)
    public Order pay(Integer userId, String orderNo) {
        Order order = detail(userId, orderNo);
        if (order.getStatus() != 10) {
            throw new BizException(40006, "当前状态不能支付");
        }
        if (orderMapper.markPaid(orderNo, LocalDateTime.now()) == 0) {
            throw new BizException(40006, "订单状态已变化，请刷新重试");
        }
        orderItemMapper.listByOrder(order.getId())
                .forEach(item -> productMapper.increaseSales(item.getProductId(), item.getQuantity()));
        return orderMapper.findByNo(orderNo);
    }

    /** 取消：只有待支付可取消，并回补库存 */
    @Transactional(rollbackFor = Exception.class)
    public Order cancel(Integer userId, String orderNo) {
        Order order = detail(userId, orderNo);
        if (order.getStatus() != 10) {
            throw new BizException(40007, "只有待支付的订单可以取消");
        }
        if (orderMapper.markCancelled(orderNo, 10, LocalDateTime.now()) == 0) {
            throw new BizException(40007, "订单状态已变化，请刷新重试");
        }
        orderItemMapper.listByOrder(order.getId())
                .forEach(item -> productMapper.restoreStock(item.getProductId(), item.getQuantity()));
        return orderMapper.findByNo(orderNo);
    }

    /** 确认收货：已发货 → 已完成 */
    public Order finish(Integer userId, String orderNo) {
        Order order = detail(userId, orderNo);
        if (order.getStatus() != 30) {
            throw new BizException(40008, "只有已发货的订单可以确认收货");
        }
        orderMapper.markFinished(orderNo, LocalDateTime.now());
        return orderMapper.findByNo(orderNo);
    }

    /* ---------------- 管理端 ---------------- */

    public PageResult<Order> adminList(Integer status, String keyword,
                                       LocalDateTime from, LocalDateTime to,
                                       int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.min(50, Math.max(1, size));
        long total = orderMapper.countAdmin(status, keyword, from, to);
        List<Order> records = total == 0
                ? List.of()
                : orderMapper.listAdmin(status, keyword, from, to, (safePage - 1) * safeSize, safeSize);
        records.forEach(o -> o.setItems(orderItemMapper.listByOrder(o.getId())));
        return new PageResult<>(records, total, safePage, safeSize);
    }

    @Transactional(rollbackFor = Exception.class)
    public Order ship(String orderNo) {
        Order order = orderMapper.findByNo(orderNo);
        if (order == null) {
            throw new BizException(40403, "订单不存在");
        }
        if (order.getStatus() != 20) {
            throw new BizException(40009, "只有已支付的订单可以发货");
        }
        if (orderMapper.markShipped(orderNo, LocalDateTime.now()) == 0) {
            throw new BizException(40009, "订单状态已变化，请刷新重试");
        }
        return orderMapper.findByNo(orderNo);
    }

    public Order adminDetail(String orderNo) {
        Order order = orderMapper.findByNo(orderNo);
        if (order == null) {
            throw new BizException(40403, "订单不存在");
        }
        order.setItems(orderItemMapper.listByOrder(order.getId()));
        return order;
    }

    /**
     * 关闭超过 minutes 分钟仍未支付的订单，并回补库存。
     * 由 OrderScheduler 每分钟调用一次。
     *
     * @return 本次关闭的订单数
     */
    @Transactional(rollbackFor = Exception.class)
    public int closeExpiredOrders(int minutes) {
        List<Order> expired = orderMapper.findExpiredUnpaid(LocalDateTime.now().minusMinutes(minutes), 100);
        int closed = 0;
        for (Order order : expired) {
            if (orderMapper.markClosed(order.getOrderNo(), LocalDateTime.now()) == 1) {
                orderItemMapper.listByOrder(order.getId())
                        .forEach(item -> productMapper.restoreStock(item.getProductId(), item.getQuantity()));
                closed++;
            }
        }
        return closed;
    }

    private String nextOrderNo() {
        return LocalDateTime.now().format(NO_FORMAT)
                + String.format("%06d", ThreadLocalRandom.current().nextInt(1_000_000));
    }
}
