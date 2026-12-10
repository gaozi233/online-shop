/**
 * 启动：注册路由，等会话与分类准备好再渲染
 */
;(function (global) {
  'use strict'

  var Router = global.ShopRouter
  var Data = global.ShopData
  var Store = global.ShopStore

  function notFound(container) {
    container.innerHTML =
      '<div class="home">' +
      '<div class="state">' +
      '<div class="state-emoji">🧭</div>' +
      '<p class="state-title">页面不存在</p>' +
      '<p class="state-sub">链接可能写错了，或者这个页面还没做</p>' +
      '<a class="btn ghost" href="#/">回到首页</a>' +
      '</div>' +
      '</div>'
  }

  Router.on('/', global.ShopHome.render)
  Router.on('/products/:id', global.ShopProduct.render)
  Router.on('/cart', global.ShopCart.render)
  Router.on('/checkout', global.ShopCheckout.render)
  Router.on('/orders', global.ShopOrders.render)
  Router.on('/orders/:orderNo', global.ShopOrderDetail.render)
  Router.on('/admin/products', global.ShopAdminProducts.render)
  Router.on('/admin/orders', global.ShopAdminOrders.render)
  Router.on('/admin/stats', global.ShopAdminStats.render)

  function ignore() {
    return null
  }

  var boot = Store.user.refresh()
    .then(function (user) {
      return user ? Store.cart.load().catch(ignore) : null
    })
    .catch(ignore)
    .then(function () {
      return Data.loadCategories().catch(ignore)
    })
    .then(function () {
      Router.start({ notFound: notFound })
    })

  global.ShopReady = boot
})(window)
