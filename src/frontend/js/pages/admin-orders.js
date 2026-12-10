/**
 * 管理端 · 订单管理：#/admin/orders
 */
;(function (global) {
  'use strict'

  var Api = global.ShopApi
  var Toast = global.ShopToast
  var Shell = global.ShopAdminShell
  var esc = global.ShopData.escapeHtml

  var SIZE = 10
  var state = { status: '', keyword: '', from: '', to: '', page: 1 }

  function shellHtml() {
    return (
      '<div class="admin-page">' +
      '<div class="page-head"><h2>订单管理</h2><p id="orderSummary">加载中…</p></div>' +
      Shell.navHtml('orders') +
      '<div class="admin-toolbar">' +
      '<select class="sort-select" id="orderStatus">' +
      '<option value="">全部状态</option>' +
      '<option value="10">待支付</option>' +
      '<option value="20">待发货</option>' +
      '<option value="30">已发货</option>' +
      '<option value="40">已完成</option>' +
      '<option value="50">已取消</option>' +
      '</select>' +
      '<input class="input" id="orderKeyword" placeholder="订单号">' +
      '<input class="input date-input" id="orderFrom" type="date">' +
      '<span class="toolbar-tilde">~</span>' +
      '<input class="input date-input" id="orderTo" type="date">' +
      '<button class="btn ghost" type="button" id="orderSearch">查询</button>' +
      '</div>' +
      '<div id="orderTable"></div>' +
      '<div class="pager" id="orderPager"></div>' +
      '<dialog class="admin-dialog" id="orderDialog">' +
      '<div id="orderDetail"></div>' +
      '</dialog>' +
      '</div>'
    )
  }

  function statusPill(order) {
    return '<span class="order-status s' + order.status + '">' +
      esc(order.statusText || '') + '</span>'
  }

  function rowsHtml(list) {
    return list.map(function (order) {
      var items = (order.items || []).map(function (item) {
        return esc((item.emoji || '📦') + ' ' + item.productName + ' × ' + item.quantity)
      }).join('；')

      return '<tr>' +
        '<td><span class="mono">' + esc(order.orderNo) + '</span></td>' +
        '<td>' + Shell.fmt(order.createdAt) + '</td>' +
        '<td><div class="order-items-cell">' + items + '</div></td>' +
        '<td>¥' + Shell.money(order.totalAmount) + '</td>' +
        '<td>' + statusPill(order) + '</td>' +
        '<td class="admin-actions">' +
        (order.status === 20
          ? '<button type="button" class="primary" data-ship="' + esc(order.orderNo) + '">发货</button>'
          : '') +
        '<button type="button" data-detail="' + esc(order.orderNo) + '">详情</button>' +
        '</td>' +
        '</tr>'
    }).join('')
  }

  function render(container) {
    if (!Shell.guard(container)) return

    container.innerHTML = shellHtml()
    var refs = {
      summary: container.querySelector('#orderSummary'),
      table: container.querySelector('#orderTable'),
      pager: container.querySelector('#orderPager'),
      status: container.querySelector('#orderStatus'),
      keyword: container.querySelector('#orderKeyword'),
      from: container.querySelector('#orderFrom'),
      to: container.querySelector('#orderTo'),
      dialog: container.querySelector('#orderDialog'),
      detail: container.querySelector('#orderDetail')
    }

    function applyFilters() {
      state.status = refs.status.value
      state.keyword = refs.keyword.value.trim()
      state.from = refs.from.value
      state.to = refs.to.value
      state.page = 1
      load(container, refs)
    }

    container.querySelector('#orderSearch').addEventListener('click', applyFilters)
    refs.status.addEventListener('change', applyFilters)
    refs.keyword.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault()
        applyFilters()
      }
    })

    refs.pager.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-page]')
      if (!btn) return
      state.page = Number(btn.getAttribute('data-page'))
      load(container, refs)
    })

    refs.table.addEventListener('click', function (event) {
      var ship = event.target.closest('[data-ship]')
      if (ship) {
        var orderNo = ship.getAttribute('data-ship')
        if (!global.confirm('确认对订单 ' + orderNo + ' 发货？')) return
        Api.post('/admin/orders/' + encodeURIComponent(orderNo) + '/ship')
          .then(function () {
            Toast.show('已发货', 'success')
            load(container, refs)
          })
          .catch(function (error) {
            Toast.show(error.message || '发货失败', 'warn')
          })
        return
      }

      var detail = event.target.closest('[data-detail]')
      if (detail) {
        showDetail(refs, detail.getAttribute('data-detail'))
      }
    })

    load(container, refs)
  }

  function load(container, refs) {
    refs.table.innerHTML = '<div class="state"><div class="state-emoji">⏳</div><p class="state-title">加载中…</p></div>'
    refs.pager.innerHTML = ''

    var params = ['page=' + state.page, 'size=' + SIZE]
    if (state.status) params.push('status=' + state.status)
    if (state.keyword) params.push('keyword=' + encodeURIComponent(state.keyword))
    if (state.from) params.push('from=' + state.from)
    if (state.to) params.push('to=' + state.to)

    Api.get('/admin/orders?' + params.join('&'))
      .then(function (page) {
        if (!document.body.contains(refs.table)) return
        var list = page.records || []
        refs.summary.innerHTML = '共 <b>' + page.total + '</b> 笔订单'
        if (!list.length) {
          refs.table.innerHTML = '<div class="state"><div class="state-emoji">📋</div>' +
            '<p class="state-title">没有符合条件的订单</p></div>'
          return
        }
        refs.table.innerHTML = '<table class="admin-table"><thead><tr>' +
          '<th>订单号</th><th>下单时间</th><th>商品</th><th>金额</th><th>状态</th><th>操作</th>' +
          '</tr></thead><tbody>' + rowsHtml(list) + '</tbody></table>'
        refs.pager.innerHTML = Shell.pagerHtml(page.page, page.total, SIZE)
      })
      .catch(function (error) {
        refs.table.innerHTML = '<div class="state"><div class="state-emoji">⚠️</div>' +
          '<p class="state-title">' + esc(error.message || '加载失败') + '</p></div>'
      })
  }

  function showDetail(refs, orderNo) {
    refs.detail.innerHTML = '<p class="state-sub">加载中…</p>'
    refs.dialog.showModal()

    Api.get('/admin/orders/' + encodeURIComponent(orderNo))
      .then(function (order) {
        var rows = (order.items || []).map(function (item) {
          return '<tr><td>' + esc((item.emoji || '📦') + ' ' + item.productName) + '</td>' +
            '<td>¥' + Shell.money(item.price) + '</td><td>× ' + item.quantity + '</td>' +
            '<td class="right">¥' + Shell.money(item.subtotal) + '</td></tr>'
        }).join('')

        refs.detail.innerHTML =
          '<h3 class="panel-title">订单 ' + esc(order.orderNo) + '</h3>' +
          '<p class="order-time">' + Shell.fmt(order.createdAt) + '　' + statusPill(order) + '</p>' +
          '<table class="order-table"><thead><tr><th>商品</th><th>单价</th><th>数量</th><th class="right">小计</th></tr></thead>' +
          '<tbody>' + rows + '</tbody></table>' +
          '<div class="checkout-total">合计 <b>¥' + Shell.money(order.totalAmount) + '</b></div>' +
          '<dl class="address"><dt>收货人</dt><dd>' + esc(order.receiverName) + '</dd>' +
          '<dt>手机号</dt><dd>' + esc(order.receiverPhone) + '</dd>' +
          '<dt>地址</dt><dd>' + esc(order.receiverAddress) + '</dd>' +
          (order.remark ? '<dt>备注</dt><dd>' + esc(order.remark) + '</dd>' : '') +
          '</dl>' +
          '<div class="admin-dialog-actions"><button class="btn ghost" type="button" id="detailClose">关闭</button></div>'

        refs.detail.querySelector('#detailClose').addEventListener('click', function () {
          refs.dialog.close()
        })
      })
      .catch(function (error) {
        refs.detail.innerHTML = '<p class="state-title">' + esc(error.message || '加载失败') + '</p>' +
          '<div class="admin-dialog-actions"><button class="btn ghost" type="button" id="detailClose">关闭</button></div>'
        refs.detail.querySelector('#detailClose').addEventListener('click', function () {
          refs.dialog.close()
        })
      })
  }

  global.ShopAdminOrders = { render: render }
})(window)
