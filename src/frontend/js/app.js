/**
 * 启动：注册路由，交给 router 渲染
 * 以后加页面就在下面加一行 Router.on(...)
 */
;(function (global) {
  'use strict'

  var Router = global.ShopRouter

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

  Router.start({ notFound: notFound })
})(window)
