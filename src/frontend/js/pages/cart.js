/**
 * 购物车页：#/cart
 */
;(function (global) {
  'use strict'

  var Store = global.ShopStore
  var Toast = global.ShopToast
  var esc = global.ShopData.escapeHtml

  function money(value) {
    return Number(value).toFixed(2)
  }

  function loginHint(container) {
    container.innerHTML =
      '<div class="home"><div class="state">' +
      '<div class="state-emoji">🔒</div>' +
      '<p class="state-title">请先登录</p>' +
      '<p class="state-sub">登录后才能查看购物车</p>' +
      '<button class="btn primary" type="button" data-login>去登录</button>' +
      '</div></div>'
    container.querySelector('[data-login]').addEventListener('click', function () {
      global.ShopHeader.openAuth('login')
    })
  }

  function emptyHtml() {
    return (
      '<div class="home"><div class="state">' +
      '<div class="state-emoji">🛒</div>' +
      '<p class="state-title">购物车还是空的</p>' +
      '<p class="state-sub">去挑几件喜欢的商品吧</p>' +
      '<a class="btn ghost" href="#/">去逛逛</a>' +
      '</div></div>'
    )
  }

  function rowHtml(item) {
    var max = Math.min(99, Math.max(1, item.stock || 99))
    var hue = item.hue == null ? 210 : item.hue
    var visual = item.image
      ? '<img class="thumb-img" src="' + esc(item.image) + '" alt="">'
      : '<span class="emoji" aria-hidden="true">' + esc(item.emoji || '📦') + '</span>'

    return (
      '<article class="cart-row" data-product="' + item.productId + '">' +
      '<div class="cart-thumb" style="background-image:linear-gradient(135deg,hsl(' +
      hue + ' 84% 96%),hsl(' + hue + ' 60% 85%))">' + visual + '</div>' +
      '<div class="cart-main">' +
      '<h3 class="cart-name"><a href="#/products/' + item.productId + '">' + esc(item.name) + '</a></h3>' +
      '<p class="cart-meta">单价 ¥' + money(item.price) + '　库存 ' + (item.stock || 0) + ' 件</p>' +
      '</div>' +
      '<div class="qty">' +
      '<button type="button" data-step="-1" aria-label="减少">−</button>' +
      '<input type="number" min="1" max="' + max + '" value="' + item.quantity + '" data-qty aria-label="数量">' +
      '<button type="button" data-step="1" aria-label="增加">+</button>' +
      '</div>' +
      '<div class="cart-subtotal">¥' + money(item.subtotal != null ? item.subtotal : item.price * item.quantity) + '</div>' +
      '<button class="cart-remove" type="button" data-remove>删除</button>' +
      '</article>'
    )
  }

  function shellHtml(items, count, amount) {
    return (
      '<div class="cart-page">' +
      '<div class="page-head"><h2>购物车</h2><p>共 <b>' + count + '</b> 件商品</p></div>' +
      '<div class="cart-list">' + items.map(rowHtml).join('') + '</div>' +
      '<div class="cart-footer">' +
      '<button class="btn ghost" type="button" data-clear>清空购物车</button>' +
      '<div class="cart-total">合计 <b>¥' + money(amount) + '</b></div>' +
      '<a class="btn primary" href="#/checkout">去结算</a>' +
      '</div>' +
      '</div>'
    )
  }

  function paint(container) {
    var items = Store.cart.items()
    if (!items.length) {
      container.innerHTML = emptyHtml()
      return
    }
    container.innerHTML = shellHtml(items, Store.cart.count(), Store.cart.amount())
    bind(container)
  }

  function render(container) {
    if (!Store.user.isLoggedIn()) {
      loginHint(container)
      return
    }

    container.innerHTML =
      '<div class="cart-page"><div class="state">' +
      '<div class="state-emoji">⏳</div>' +
      '<p class="state-title">正在加载购物车…</p>' +
      '</div></div>'

    Store.cart.load()
      .then(function () {
        if (document.body.contains(container)) paint(container)
      })
      .catch(function (error) {
        container.innerHTML =
          '<div class="home"><div class="state">' +
          '<div class="state-emoji">⚠️</div>' +
          '<p class="state-title">' + esc(error.message || '购物车加载失败') + '</p>' +
          '<button class="btn ghost" type="button" data-retry>重试</button>' +
          '</div></div>'
        container.querySelector('[data-retry]').addEventListener('click', function () {
          render(container)
        })
      })
  }

  function bind(container) {
    container.addEventListener('click', function (event) {
      var row = event.target.closest('.cart-row')

      if (!row) {
        if (event.target.closest('[data-clear]')) {
          Store.cart.clear()
            .then(function () {
              Toast.show('购物车已清空', 'success')
              paint(container)
            })
            .catch(function (error) {
              Toast.show(error.message || '操作失败', 'warn')
            })
        }
        return
      }

      var productId = Number(row.getAttribute('data-product'))
      var input = row.querySelector('[data-qty]')
      var stepBtn = event.target.closest('[data-step]')

      if (stepBtn) {
        var max = Number(input.getAttribute('max')) || 99
        var next = (Number(input.value) || 1) + Number(stepBtn.getAttribute('data-step'))
        next = Math.min(max, Math.max(1, next))
        update(productId, next)
        return
      }

      if (event.target.closest('[data-remove]')) {
        Store.cart.remove(productId)
          .then(function () {
            Toast.show('已从购物车移除', 'success')
            paint(container)
          })
          .catch(function (error) {
            Toast.show(error.message || '删除失败', 'warn')
          })
      }
    })

    container.addEventListener('change', function (event) {
      var input = event.target.closest('[data-qty]')
      if (!input) return
      var row = input.closest('.cart-row')
      var productId = Number(row.getAttribute('data-product'))
      var max = Number(input.getAttribute('max')) || 99
      update(productId, Math.min(max, Math.max(1, Number(input.value) || 1)))
    })

    function update(productId, quantity) {
      Store.cart.updateQuantity(productId, quantity)
        .then(function () {
          paint(container)
        })
        .catch(function (error) {
          Toast.show(error.message || '修改失败', 'warn')
          Store.cart.load().then(function () {
            paint(container)
          })
        })
    }
  }

  global.ShopCart = { render: render }
})(window)
