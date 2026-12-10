/**
 * 我的订单：#/orders（列表）  #/orders/:orderNo（详情）
 */
;(function (global) {
  'use strict'

  var Store = global.ShopStore
  var Toast = global.ShopToast
  var esc = global.ShopData.escapeHtml

  var TABS = [
    { value: '', label: '全部' },
    { value: '10', label: '待支付' },
    { value: '20', label: '待发货' },
    { value: '30', label: '已发货' },
    { value: '40', label: '已完成' }
  ]

  function money(value) {
    return Number(value).toFixed(2)
  }

  function fmt(iso) {
    if (!iso) return '—'
    var d = new Date(iso)
    if (isNaN(d.getTime())) return String(iso)
    function pad(n) {
      return n < 10 ? '0' + n : String(n)
    }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
  }

  function loginHint(container) {
    container.innerHTML =
      '<div class="home"><div class="state">' +
      '<div class="state-emoji">🔒</div>' +
      '<p class="state-title">请先登录</p>' +
      '<p class="state-sub">登录后才能查看订单</p>' +
      '<button class="btn primary" type="button" data-login>去登录</button>' +
      '</div></div>'
    container.querySelector('[data-login]').addEventListener('click', function () {
      global.ShopHeader.openAuth('login')
    })
  }

  function actionsHtml(order, withViewLink) {
    var actions = withViewLink === false
      ? ''
      : '<a class="btn ghost small" href="#/orders/' + order.orderNo + '">查看详情</a>'
    if (order.status === 10) {
      actions = '<button class="btn ghost small" type="button" data-cancel="' + order.orderNo + '">取消</button>' +
        '<button class="btn primary small" type="button" data-pay="' + order.orderNo + '">去支付</button>' + actions
    } else if (order.status === 30) {
      actions = '<button class="btn primary small" type="button" data-finish="' + order.orderNo + '">确认收货</button>' + actions
    }
    return actions ? '<div class="order-actions">' + actions + '</div>' : ''
  }

  function cardHtml(order) {
    var items = (order.items || []).map(function (item) {
      return '<span class="order-item">' + esc(item.emoji || '📦') + ' ' + esc(item.productName) +
        ' × ' + item.quantity + '</span>'
    }).join('')

    return (
      '<article class="order-card">' +
      '<header class="order-head">' +
      '<span class="order-no">' + esc(order.orderNo) + '</span>' +
      '<span class="order-time">' + fmt(order.createdAt) + '</span>' +
      '<span class="order-status s' + order.status + '">' + esc(order.statusText || Store.orders.statusText(order.status)) + '</span>' +
      '</header>' +
      '<div class="order-items">' + items + '</div>' +
      '<footer class="order-foot">' +
      '<span class="order-total">合计 <b>¥' + money(order.totalAmount) + '</b></span>' +
      actionsHtml(order, true) +
      '</footer>' +
      '</article>'
    )
  }

  /* ---------------- 列表 ---------------- */

  function render(container, ctx) {
    if (!Store.user.isLoggedIn()) {
      loginHint(container)
      return
    }

    var status = ctx.query.status === undefined ? '' : String(ctx.query.status)

    container.innerHTML =
      '<div class="orders-page">' +
      '<div class="page-head"><h2>我的订单</h2><p>加载中…</p></div>' +
      '</div>'

    Store.orders.list(status, 1, 20)
      .then(function (page) {
        if (!document.body.contains(container)) return
        paint(container, ctx, status, page.records || [], page.total)
      })
      .catch(function (error) {
        if (!document.body.contains(container)) return
        container.innerHTML =
          '<div class="home"><div class="state">' +
          '<div class="state-emoji">⚠️</div>' +
          '<p class="state-title">' + esc(error.message || '订单加载失败') + '</p>' +
          '</div></div>'
      })
  }

  function paint(container, ctx, status, orders, total) {
    var tabs = TABS.map(function (tab) {
      var active = tab.value === status
      var href = tab.value ? '#/orders?status=' + tab.value : '#/orders'
      return '<a class="chip' + (active ? ' active' : '') + '" href="' + href + '">' + tab.label + '</a>'
    }).join('')

    container.innerHTML =
      '<div class="orders-page">' +
      '<div class="page-head"><h2>我的订单</h2><p>共 <b>' + total + '</b> 笔</p></div>' +
      '<div class="filters"><div class="chips">' + tabs + '</div></div>' +
      (orders.length
        ? '<div class="orders-list">' + orders.map(cardHtml).join('') + '</div>'
        : '<div class="state"><div class="state-emoji">📦</div>' +
          '<p class="state-title">还没有订单</p>' +
          '<p class="state-sub">下单后可以在这里查看状态</p>' +
          '<a class="btn ghost" href="#/">去逛逛</a></div>') +
      '</div>'

    bind(container, function () {
      render(container, ctx)
    })
  }

  function bind(container, refresh) {
    container.addEventListener('click', function (event) {
      var pay = event.target.closest('[data-pay]')
      if (pay) {
        run(Store.orders.pay(pay.getAttribute('data-pay')), '支付成功（模拟）', refresh)
        return
      }
      var cancel = event.target.closest('[data-cancel]')
      if (cancel) {
        run(Store.orders.cancel(cancel.getAttribute('data-cancel')), '订单已取消', refresh)
        return
      }
      var finish = event.target.closest('[data-finish]')
      if (finish) {
        run(Store.orders.finish(finish.getAttribute('data-finish')), '已确认收货', refresh)
      }
    })
  }

  function run(task, successText, refresh) {
    task.then(function () {
      Toast.show(successText, 'success')
      refresh()
    }).catch(function (error) {
      Toast.show(error.message || '操作失败', 'warn')
    })
  }

  /* ---------------- 详情 ---------------- */

  function timelineHtml(order) {
    var steps = [
      { label: '提交订单', time: order.createdAt },
      { label: '完成支付', time: order.payTime },
      { label: '商家发货', time: order.shipTime },
      { label: '确认收货', time: order.finishTime }
    ]
    if (order.status === 50 || order.status === 60) {
      steps = [
        { label: '提交订单', time: order.createdAt },
        { label: Store.orders.statusText(order.status), time: order.cancelTime }
      ]
    }

    return '<ol class="timeline">' + steps.map(function (step) {
      return '<li class="' + (step.time ? 'done' : '') + '">' +
        '<span class="step-name">' + step.label + '</span>' +
        '<span class="step-time">' + fmt(step.time) + '</span>' +
        '</li>'
    }).join('') + '</ol>'
  }

  function renderDetail(container, ctx) {
    if (!Store.user.isLoggedIn()) {
      loginHint(container)
      return
    }

    container.innerHTML = '<div class="home"><div class="state"><div class="state-emoji">⏳</div><p class="state-title">加载订单…</p></div></div>'

    Store.orders.find(ctx.params.orderNo)
      .then(function (order) {
        if (!document.body.contains(container)) return
        paintDetail(container, ctx, order)
      })
      .catch(function (error) {
        if (!document.body.contains(container)) return
        container.innerHTML =
          '<div class="home"><div class="state">' +
          '<div class="state-emoji">🧭</div>' +
          '<p class="state-title">订单不存在</p>' +
          '<p class="state-sub">' + esc(error.message || '可能链接有误') + '</p>' +
          '<a class="btn ghost" href="#/orders">回到我的订单</a>' +
          '</div></div>'
      })
  }

  function paintDetail(container, ctx, order) {
    var rows = (order.items || []).map(function (item) {
      return '<tr>' +
        '<td>' + esc(item.emoji || '📦') + ' ' + esc(item.productName) + '</td>' +
        '<td>¥' + money(item.price) + '</td>' +
        '<td>× ' + item.quantity + '</td>' +
        '<td class="right">¥' + money(item.subtotal) + '</td>' +
        '</tr>'
    }).join('')

    container.innerHTML =
      '<div class="checkout-page">' +
      '<nav class="crumbs"><a href="#/orders">我的订单</a><span>/</span><em>' + esc(order.orderNo) + '</em></nav>' +

      '<section class="panel order-detail">' +
      '<div class="order-detail-head">' +
      '<div><h2 class="panel-title">订单 ' + esc(order.orderNo) + '</h2>' +
      '<p class="order-time">下单时间 ' + fmt(order.createdAt) + '</p></div>' +
      '<span class="order-status s' + order.status + '">' + esc(order.statusText || Store.orders.statusText(order.status)) + '</span>' +
      '</div>' +
      timelineHtml(order) +
      '</section>' +

      '<section class="panel">' +
      '<h2 class="panel-title">商品明细</h2>' +
      '<table class="order-table"><thead><tr><th>商品</th><th>单价</th><th>数量</th><th class="right">小计</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>' +
      '<div class="checkout-total">合计 <b>¥' + money(order.totalAmount) + '</b></div>' +
      '</section>' +

      '<section class="panel">' +
      '<h2 class="panel-title">收货信息</h2>' +
      '<dl class="address">' +
      '<dt>收货人</dt><dd>' + esc(order.receiverName) + '</dd>' +
      '<dt>手机号</dt><dd>' + esc(order.receiverPhone) + '</dd>' +
      '<dt>地址</dt><dd>' + esc(order.receiverAddress) + '</dd>' +
      (order.remark ? '<dt>备注</dt><dd>' + esc(order.remark) + '</dd>' : '') +
      '</dl>' +
      '</section>' +

      detailActionsHtml(order) +
      '</div>'

    bind(container, function () {
      renderDetail(container, ctx)
    })
  }

  function detailActionsHtml(order) {
    var html = actionsHtml(order, false)
    return html ? '<div class="detail-actions-row">' + html + '</div>' : ''
  }

  global.ShopOrders = { render: render }
  global.ShopOrderDetail = { render: renderDetail }
})(window)
