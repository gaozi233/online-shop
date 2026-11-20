/**
 * 状态管理（纯前端）：登录态 + 购物车
 * 刷新页面后重置；如需持久化可换成 localStorage。
 */
;(function (global) {
  'use strict'

  var ACCOUNTS = [
    { username: 'guest', password: 'Guest@123456', nickname: '游客同学', role: 0 },
    { username: 'admin', password: 'Admin@123456', nickname: '销售管理员', role: 1 }
  ]

  var state = { user: null, cart: [] }
  var listeners = []

  function notify() {
    listeners.forEach(function (fn) {
      fn()
    })
  }

  var cart = {
    items: function () {
      return state.cart.slice()
    },
    count: function () {
      return state.cart.reduce(function (sum, item) {
        return sum + item.quantity
      }, 0)
    },
    amount: function () {
      return state.cart.reduce(function (sum, item) {
        return sum + item.price * item.quantity
      }, 0)
    },
    add: function (product, quantity) {
      quantity = quantity || 1
      var found = null
      for (var i = 0; i < state.cart.length; i++) {
        if (state.cart[i].productId === product.id) {
          found = state.cart[i]
          break
        }
      }
      if (found) {
        found.quantity += quantity
      } else {
        state.cart.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          emoji: product.emoji,
          hue: product.hue,
          quantity: quantity
        })
      }
      notify()
      return cart.count()
    },
    clear: function () {
      state.cart = []
      notify()
    }
  }

  var user = {
    current: function () {
      return state.user
    },
    isLoggedIn: function () {
      return !!state.user
    },
    login: function (username, password) {
      var name = String(username).trim()
      var account = null
      for (var i = 0; i < ACCOUNTS.length; i++) {
        if (ACCOUNTS[i].username === name) {
          account = ACCOUNTS[i]
          break
        }
      }
      if (!account || account.password !== password) {
        throw new Error('用户名或密码错误')
      }
      state.user = {
        username: account.username,
        nickname: account.nickname,
        role: account.role
      }
      notify()
      return state.user
    },
    register: function (info) {
      state.user = {
        username: String(info.username).trim(),
        nickname: String(info.nickname || info.username).trim(),
        role: 0
      }
      notify()
      return state.user
    },
    logout: function () {
      state.user = null
      notify()
    }
  }

  global.ShopStore = {
    cart: cart,
    user: user,
    onChange: function (fn) {
      listeners.push(fn)
      return fn
    }
  }
})(window)
