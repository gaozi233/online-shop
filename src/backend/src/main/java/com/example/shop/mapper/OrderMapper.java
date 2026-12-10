package com.example.shop.mapper;

import com.example.shop.entity.Order;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Mapper
public interface OrderMapper {

    int insert(Order order);

    Order findByNo(@Param("orderNo") String orderNo);

    List<Order> listByUser(@Param("userId") Integer userId,
                           @Param("status") Integer status,
                           @Param("offset") int offset,
                           @Param("size") int size);

    long countByUser(@Param("userId") Integer userId, @Param("status") Integer status);

    List<Order> listAdmin(@Param("status") Integer status,
                          @Param("keyword") String keyword,
                          @Param("from") LocalDateTime from,
                          @Param("to") LocalDateTime to,
                          @Param("offset") int offset,
                          @Param("size") int size);

    long countAdmin(@Param("status") Integer status,
                    @Param("keyword") String keyword,
                    @Param("from") LocalDateTime from,
                    @Param("to") LocalDateTime to);

    int markPaid(@Param("orderNo") String orderNo, @Param("time") LocalDateTime time);

    int markShipped(@Param("orderNo") String orderNo, @Param("time") LocalDateTime time);

    int markCancelled(@Param("orderNo") String orderNo,
                      @Param("expectStatus") Integer expectStatus,
                      @Param("time") LocalDateTime time);

    int markFinished(@Param("orderNo") String orderNo, @Param("time") LocalDateTime time);

    int markClosed(@Param("orderNo") String orderNo, @Param("time") LocalDateTime time);

    List<Order> findExpiredUnpaid(@Param("before") LocalDateTime before, @Param("limit") int limit);

    List<Map<String, Object>> statsDaily(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    Map<String, Object> statsSummary(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    List<Map<String, Object>> topProducts(@Param("from") LocalDateTime from,
                                          @Param("to") LocalDateTime to,
                                          @Param("limit") int limit);
}
