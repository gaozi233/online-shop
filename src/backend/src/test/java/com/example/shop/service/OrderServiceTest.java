package com.example.shop.service;

import com.example.shop.common.BizException;
import com.example.shop.dto.ShopDtos.OrderCreateRequest;
import com.example.shop.entity.CartItem;
import com.example.shop.entity.Order;
import com.example.shop.entity.OrderItem;
import com.example.shop.mapper.CartItemMapper;
import com.example.shop.mapper.OrderItemMapper;
import com.example.shop.mapper.OrderMapper;
import com.example.shop.mapper.ProductMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * 下单逻辑的单元测试：不连数据库，用 mock 验证事务内的行为。
 */
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    @Mock
    private OrderMapper orderMapper;

    @Mock
    private OrderItemMapper orderItemMapper;

    @Mock
    private CartItemMapper cartItemMapper;

    @Mock
    private ProductMapper productMapper;

    private OrderService orderService;

    @BeforeEach
    void setUp() {
        orderService = new OrderService(orderMapper, orderItemMapper, cartItemMapper, productMapper);
    }

    private CartItem cartItem(int productId, String name, String price, int quantity) {
        CartItem item = new CartItem();
        item.setProductId(productId);
        item.setName(name);
        item.setPrice(new BigDecimal(price));
        item.setQuantity(quantity);
        return item;
    }

    private OrderCreateRequest request() {
        return new OrderCreateRequest("张三", "13800000000", "广州市天河区五山路 381 号", "尽快发货");
    }

    @Test
    @DisplayName("下单成功：扣库存、算总额、写明细、清空购物车")
    void createOrderDeductsStockAndClearsCart() {
        CartItem keyboard = cartItem(1, "机械键盘", "299.00", 2);
        CartItem mouse = cartItem(2, "无线鼠标", "129.00", 1);
        when(cartItemMapper.listByUser(10)).thenReturn(new ArrayList<>(List.of(keyboard, mouse)));
        when(productMapper.deductStock(1, 2)).thenReturn(1);
        when(productMapper.deductStock(2, 1)).thenReturn(1);
        when(orderItemMapper.batchInsert(anyList())).thenReturn(2);
        doAnswer(invocation -> {
            Order inserted = invocation.getArgument(0);
            inserted.setId(100);
            return 1;
        }).when(orderMapper).insert(any(Order.class));

        Order order = orderService.create(10, request());

        assertEquals(0, new BigDecimal("727.00").compareTo(order.getTotalAmount()));
        assertEquals(2, order.getItems().size());
        assertEquals(10, order.getStatus());
        verify(cartItemMapper).clear(10);
        verify(orderMapper).insert(any(Order.class));
        verify(orderItemMapper).batchInsert(anyList());
    }

    @Test
    @DisplayName("库存不足：抛业务异常，不落单、不清购物车")
    void createOrderFailsWhenStockNotEnough() {
        CartItem monitor = cartItem(3, "27 英寸显示器", "899.00", 5);
        when(cartItemMapper.listByUser(10)).thenReturn(new ArrayList<>(List.of(monitor)));
        when(productMapper.deductStock(3, 5)).thenReturn(0);

        BizException error = assertThrows(BizException.class, () -> orderService.create(10, request()));

        assertEquals(40005, error.getCode());
        verify(orderMapper, never()).insert(any(Order.class));
        verify(orderItemMapper, never()).batchInsert(anyList());
        verify(cartItemMapper, never()).clear(10);
    }

    @Test
    @DisplayName("购物车为空：直接拒绝")
    void createOrderRejectsEmptyCart() {
        when(cartItemMapper.listByUser(10)).thenReturn(new ArrayList<>());

        BizException error = assertThrows(BizException.class, () -> orderService.create(10, request()));

        assertEquals(40004, error.getCode());
        verify(orderMapper, never()).insert(any(Order.class));
    }

    @Test
    @DisplayName("超时未支付：关闭订单并回补库存")
    void closeExpiredOrdersRestoresStock() {
        Order expired = new Order();
        expired.setId(9);
        expired.setOrderNo("20261210000000000001");
        expired.setStatus(10);

        OrderItem item = new OrderItem();
        item.setProductId(7);
        item.setQuantity(3);

        when(orderMapper.findExpiredUnpaid(any(), eq(100))).thenReturn(List.of(expired));
        when(orderMapper.markClosed(eq("20261210000000000001"), any())).thenReturn(1);
        when(orderItemMapper.listByOrder(9)).thenReturn(List.of(item));

        int closed = orderService.closeExpiredOrders(30);

        assertEquals(1, closed);
        verify(productMapper).restoreStock(7, 3);
    }

    @Test
    @DisplayName("取消订单：只有待支付可取消，并回补库存")
    void cancelRestoresStock() {
        Order order = new Order();
        order.setId(11);
        order.setOrderNo("20261210000000000002");
        order.setUserId(10);
        order.setStatus(10);

        OrderItem item = new OrderItem();
        item.setProductId(5);
        item.setQuantity(2);

        when(orderMapper.findByNo(anyString())).thenReturn(order);
        when(orderItemMapper.listByOrder(11)).thenReturn(List.of(item));
        when(orderMapper.markCancelled(anyString(), eq(10), any())).thenReturn(1);

        orderService.cancel(10, "20261210000000000002");

        verify(productMapper).restoreStock(5, 2);
    }
}
