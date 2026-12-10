/**
 * 商品详情页：#/products/:id
 */
;(function (global) {
  'use strict'

  var Data = global.ShopData
  var Store = global.ShopStore
  var Toast = global.ShopToast
  var esc = Data.escapeHtml

  function money(value) {
    return Number(value).toFixed(2)
  }

  function badgeHtml(product) {
    if (product.stock === 0) return '<span class="badge warn">暂时缺货</span>'
    if (product.stock <= 5) return '<span class="badge warn">仅剩 ' + product.stock + ' 件</span>'
    if (product.sales >= 300) return '<span class="badge hot">热卖</span>'
    return ''
  }

  function detailHtml(product) {
    var soldOut = product.stock === 0
    var max = Math.min(99, Math.max(1, product.stock))
    var visual = product.image
      ? '<img class="thumb-img" src="' + esc(product.image) + '" alt="">'
      : '<span class="emoji" aria-hidden="true">' + esc(product.emoji) + '</span>'
    var hue = product.hue == null ? 210 : product.hue

    return (
      '<div class="detail-page">' +
      '<nav class="crumbs">' +
      '<a href="#/">首页</a><span>/</span>' +
      '<a href="#/?categoryId=' + product.categoryId + '">' + esc(Data.categoryName(product.categoryId)) + '</a>' +
      '<span>/</span><em>' + esc(product.name) + '</em>' +
      '</nav>' +

      '<div class="detail">' +
      '<div class="detail-visual" style="background-image:linear-gradient(135deg,hsl(' +
      hue + ' 84% 96%),hsl(' + hue + ' 60% 85%))">' +
      '<span class="thumb-shine" aria-hidden="true"></span>' +
      visual +
      badgeHtml(product) +
      '</div>' +

      '<div class="detail-info">' +
      '<h1 class="detail-title">' + esc(product.name) + '</h1>' +
      '<p class="detail-sub">' + esc(product.subtitle || '') + '</p>' +
      '<div class="detail-price"><i>¥</i>' + money(product.price) + '</div>' +

      '<div class="detail-meta">' +
      '<div>库存<b>' + product.stock + ' 件</b></div>' +
      '<div>已售<b>' + product.sales + ' 件</b></div>' +
      '<div>分类<b>' + esc(Data.categoryName(product.categoryId)) + '</b></div>' +
      '</div>' +

      '<div class="detail-actions">' +
      '<div class="qty">' +
      '<button type="button" data-qty="-1" aria-label="减少数量">−</button>' +
      '<input id="qtyInput" type="number" min="1" max="' + max + '" value="1" inputmode="numeric" aria-label="数量">' +
      '<button type="button" data-qty="1" aria-label="增加数量">+</button>' +
      '</div>' +
      '<button class="btn primary buy" type="button" id="addBtn"' + (soldOut ? ' disabled' : '') + '>' +
      (soldOut ? '暂时缺货' : '加入购物车') + '</button>' +
      '</div>' +

      '<a class="back-link" href="#/">← 返回商品列表</a>' +
      '</div>' +
      '</div>' +
      '</div>'
    )
  }

  function stateHtml(emoji, title, sub, withLink) {
    return '<div class="home"><div class="state">' +
      '<div class="state-emoji">' + emoji + '</div>' +
      '<p class="state-title">' + esc(title) + '</p>' +
      '<p class="state-sub">' + esc(sub || '') + '</p>' +
      (withLink ? '<a class="btn ghost" href="#/">回到商品列表</a>' : '') +
      '</div></div>'
  }

  function render(container, ctx) {
    container.innerHTML = stateHtml('⏳', '加载中…')

    Data.getProduct(ctx.params.id)
      .then(function (product) {
        if (!document.body.contains(container)) return
        container.innerHTML = detailHtml(product)
        bind(container, product)
      })
      .catch(function (error) {
        if (!document.body.contains(container)) return
        container.innerHTML = stateHtml('🧭', '商品不存在', error.message || '链接可能失效，或商品已下架', true)
      })
  }

  function bind(container, product) {
    var input = container.querySelector('#qtyInput')
    var addBtn = container.querySelector('#addBtn')
    var max = Math.min(99, Math.max(1, product.stock))

    Array.prototype.forEach.call(container.querySelectorAll('[data-qty]'), function (btn) {
      btn.addEventListener('click', function () {
        var next = (Number(input.value) || 1) + Number(btn.getAttribute('data-qty'))
        input.value = String(Math.min(max, Math.max(1, next)))
      })
    })

    input.addEventListener('change', function () {
      input.value = String(Math.min(max, Math.max(1, Number(input.value) || 1)))
    })

    if (!addBtn) return
    addBtn.addEventListener('click', function () {
      if (!Store.user.isLoggedIn()) {
        Toast.show('请先登录再加入购物车', 'warn')
        global.ShopHeader.openAuth('login')
        return
      }
      var qty = Math.min(max, Math.max(1, Number(input.value) || 1))
      addBtn.disabled = true
      Store.cart.add(product.id, qty)
        .then(function () {
          Toast.show('已加入购物车：' + product.name + ' × ' + qty, 'success')
        })
        .catch(function (error) {
          Toast.show(error.message || '加入失败', 'warn')
        })
        .then(function () {
          addBtn.disabled = false
        })
    })
  }

  global.ShopProduct = { render: render }
})(window)
