/**
 * 商品详情页：#/products/:id
 */
;(function (global) {
  'use strict'

  var Data = global.ShopData
  var Store = global.ShopStore
  var Toast = global.ShopToast
  var esc = Data.escapeHtml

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

    return (
      '<div class="detail-page">' +
      '<nav class="crumbs">' +
      '<a href="#/">首页</a><span>/</span>' +
      '<a href="#/?categoryId=' + product.categoryId + '">' + esc(Data.categoryName(product.categoryId)) + '</a>' +
      '<span>/</span><em>' + esc(product.name) + '</em>' +
      '</nav>' +

      '<div class="detail">' +
      '<div class="detail-visual" style="background-image:linear-gradient(135deg,hsl(' +
      product.hue + ' 84% 96%),hsl(' + product.hue + ' 60% 85%))">' +
      '<span class="thumb-shine" aria-hidden="true"></span>' +
      visual +
      badgeHtml(product) +
      '</div>' +

      '<div class="detail-info">' +
      '<h1 class="detail-title">' + esc(product.name) + '</h1>' +
      '<p class="detail-sub">' + esc(product.subtitle) + '</p>' +
      '<div class="detail-price"><i>¥</i>' + Number(product.price).toFixed(2) + '</div>' +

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

  function render(container, ctx) {
    var product = Data.findProduct(ctx.params.id)

    if (!product) {
      container.innerHTML =
        '<div class="home">' +
        '<div class="state">' +
        '<div class="state-emoji">🧭</div>' +
        '<p class="state-title">商品不存在</p>' +
        '<p class="state-sub">链接可能失效，或者商品已下架</p>' +
        '<a class="btn ghost" href="#/">回到商品列表</a>' +
        '</div>' +
        '</div>'
      return
    }

    container.innerHTML = detailHtml(product)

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

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        var qty = Math.min(max, Math.max(1, Number(input.value) || 1))
        Store.cart.add(product, qty)
        Toast.show('已加入购物车：' + product.name + ' × ' + qty, 'success')
      })
    }
  }

  global.ShopProduct = { render: render }
})(window)
