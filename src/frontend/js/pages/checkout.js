/**
 * 结算页：#/checkout
 */
;(function (global) {
  'use strict'

  var Store = global.ShopStore
  var Router = global.ShopRouter
  var Toast = global.ShopToast
  var esc = global.ShopData.escapeHtml

  function money(value) {
    return Number(value).toFixed(2)
  }

  function shellHtml(items, total) {
    var rows = items.map(function (item) {
      return (
        '<div class="checkout-item">' +
        '<span class="checkout-emoji" aria-hidden="true">' + esc(item.emoji || '📦') + '</span>' +
        '<span class="checkout-name">' + esc(item.name) + '</span>' +
        '<span class="checkout-qty">× ' + item.quantity + '</span>' +
        '<span class="checkout-sub">¥' + money(item.subtotal != null ? item.subtotal : item.price * item.quantity) + '</span>' +
        '</div>'
      )
    }).join('')

    return (
      '<div class="checkout-page">' +
      '<nav class="crumbs"><a href="#/cart">购物车</a><span>/</span><em>确认订单</em></nav>' +

      '<div class="checkout-grid">' +
      '<section class="panel">' +
      '<h2 class="panel-title">收货信息</h2>' +
      '<label class="field"><span class="field-label">收货人</span>' +
      '<input class="input" id="receiverName" maxlength="32" placeholder="请输入收货人姓名"></label>' +
      '<label class="field"><span class="field-label">手机号</span>' +
      '<input class="input" id="receiverPhone" maxlength="11" inputmode="numeric" placeholder="11 位手机号"></label>' +
      '<label class="field"><span class="field-label">收货地址</span>' +
      '<input class="input" id="receiverAddress" maxlength="255" placeholder="省 / 市 / 区 / 详细地址"></label>' +
      '<label class="field"><span class="field-label">备注（选填）</span>' +
      '<input class="input" id="remark" maxlength="255" placeholder="例如：工作日送货"></label>' +
      '</section>' +

      '<section class="panel">' +
      '<h2 class="panel-title">商品清单</h2>' +
      '<div class="checkout-items">' + rows + '</div>' +
      '<div class="checkout-total">合计 <b>¥' + money(total) + '</b></div>' +
      '<button class="btn primary block" type="button" id="submitOrder">提交订单</button>' +
      '<p class="checkout-tip">提交后生成订单，可在「我的订单」里完成模拟支付</p>' +
      '</section>' +
      '</div>' +
      '</div>'
    )
  }

  function stateHtml(emoji, title, sub, withLogin) {
    return '<div class="home"><div class="state">' +
      '<div class="state-emoji">' + emoji + '</div>' +
      '<p class="state-title">' + esc(title) + '</p>' +
      '<p class="state-sub">' + esc(sub || '') + '</p>' +
      (withLogin
        ? '<button class="btn primary" type="button" data-login>去登录</button>'
        : '<a class="btn ghost" href="#/">去逛逛</a>') +
      '</div></div>'
  }

  function render(container) {
    if (!Store.user.isLoggedIn()) {
      container.innerHTML = stateHtml('🔒', '请先登录', '登录后才能提交订单', true)
      container.querySelector('[data-login]').addEventListener('click', function () {
        global.ShopHeader.openAuth('login')
      })
      return
    }

    var items = Store.cart.items()
    if (!items.length) {
      container.innerHTML = stateHtml('🛒', '购物车是空的', '先挑几件商品再来结算', false)
      return
    }

    container.innerHTML = shellHtml(items, Store.cart.amount())
    container.querySelector('#submitOrder').addEventListener('click', function () {
      submit(container)
    })
  }

  function submit(container) {
    var name = container.querySelector('#receiverName').value.trim()
    var phone = container.querySelector('#receiverPhone').value.trim()
    var address = container.querySelector('#receiverAddress').value.trim()
    var remark = container.querySelector('#remark').value.trim()

    if (!name) return Toast.show('请填写收货人', 'warn')
    if (!/^1[3-9]\d{9}$/.test(phone)) return Toast.show('手机号格式不对', 'warn')
    if (!address) return Toast.show('请填写收货地址', 'warn')

    var button = container.querySelector('#submitOrder')
    button.disabled = true
    button.textContent = '提交中…'

    Store.orders.create({
      receiverName: name,
      receiverPhone: phone,
      receiverAddress: address,
      remark: remark
    }).then(function (order) {
      Toast.show('下单成功，请完成支付', 'success')
      Store.cart.load().catch(function () {})
      Router.go('/orders/' + order.orderNo)
    }).catch(function (error) {
      Toast.show(error.message || '下单失败', 'warn')
      button.disabled = false
      button.textContent = '提交订单'
    })
  }

  global.ShopCheckout = { render: render }
})(window)
