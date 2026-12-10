/**
 * 状态管理：登录态 / 购物车 / 订单
 * 数据都在后端，本地只缓存一份购物车与用户信息用于即时渲染。
 */
;(function (global) {
  'use strict'

  var api = global.ShopApi
  var storage = global.ShopStorage

  var state = {
    user: storage.get('user', null),
    cart: { items: [], count: 0, amount: 0 }
  }

  var listeners = []

  function notify() {
    listeners.forEach(function (fn) {
      fn()
    })
  }

  function setUser(user) {
    state.user = user || null
    if (user) storage.set('user', user)
    else storage.remove('user')
    notify()
  }

  function setCart(summary) {
    state.cart = {
      items: (summary && summary.items) || [],
      count: (summary && summary.count) || 0,
      amount: (summary && summary.amount) || 0
    }
    notify()
    return state.cart
  }

  /* ---------------- 用户 ---------------- */
  var user = {
    current: function () {
      return state.user
    },
    isLoggedIn: function () {
      return !!state.user
    },
    isAdmin: function () {
      return !!state.user && Number(state.user.role) === 1
    },
    login: function (username, password) {
      return api.post('/auth/login', { username: username, password: password }).then(function (data) {
        setUser(data)
        return data
      })
    },
    register: function (info) {
      return api.post('/auth/register', info).then(function (data) {
        setUser(data)
        return data
      })
    },
    logout: function () {
      return api.post('/auth/logout').then(function () {
        setUser(null)
        setCart(null)
      })
    },
    /** 刷新时用会话恢复登录态；未登录返回 null */
    refresh: function () {
      return api.get('/user/me')
        .then(function (data) {
          setUser(data)
          return data
        })
        .catch(function () {
          setUser(null)
          return null
        })
    }
  }

  /* ---------------- 购物车 ---------------- */
  var cart = {
    items: function () {
      return state.cart.items
    },
    count: function () {
      return state.cart.count
    },
    amount: function () {
      return state.cart.amount
    },
    load: function () {
      if (!user.isLoggedIn()) return Promise.resolve(state.cart)
      return api.get('/cart').then(setCart)
    },
    add: function (productId, quantity) {
      return api.post('/cart/items', {
        productId: Number(productId),
        quantity: Number(quantity) || 1
      }).then(setCart)
    },
    updateQuantity: function (productId, quantity) {
      return api.put('/cart/items/' + encodeURIComponent(productId), {
        quantity: Number(quantity)
      }).then(setCart)
    },
    remove: function (productId) {
      return api.del('/cart/items/' + encodeURIComponent(productId)).then(setCart)
    },
    clear: function () {
      return api.del('/cart').then(setCart)
    }
  }

  /* ---------------- 订单 ---------------- */
  var STATUS_TEXT = {
    10: '待支付',
    20: '已支付，待发货',
    30: '已发货',
    40: '已完成',
    50: '已取消',
    60: '已关闭'
  }

  var orders = {
    statusText: function (status) {
      return STATUS_TEXT[Number(status)] || '未知状态'
    },
    list: function (status, page, size) {
      var params = []
      if (status !== undefined && status !== null && status !== '') params.push('status=' + status)
      params.push('page=' + (Number(page) || 1))
      params.push('size=' + (Number(size) || 10))
      return api.get('/orders?' + params.join('&'))
    },
    find: function (orderNo) {
      return api.get('/orders/' + encodeURIComponent(orderNo))
    },
    create: function (payload) {
      return api.post('/orders', payload)
    },
    pay: function (orderNo) {
      return api.post('/orders/' + encodeURIComponent(orderNo) + '/pay')
    },
    cancel: function (orderNo) {
      return api.post('/orders/' + encodeURIComponent(orderNo) + '/cancel')
    },
    finish: function (orderNo) {
      return api.post('/orders/' + encodeURIComponent(orderNo) + '/finish')
    }
  }

  global.ShopStore = {
    user: user,
    cart: cart,
    orders: orders,
    onChange: function (fn) {
      listeners.push(fn)
      return fn
    }
  }
})(window)
