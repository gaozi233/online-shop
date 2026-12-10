/**
 * 状态管理：登录态 + 购物车
 * 每次变化都写进 localStorage（键：yunshi:user、yunshi:cart），刷新不丢。
 */
;(function (global) {
  'use strict'

  var storage = global.ShopStorage

  var ACCOUNTS = [
    { username: 'guest', password: 'Guest@123456', nickname: '游客同学', role: 0 },
    { username: 'admin', password: 'Admin@123456', nickname: '销售管理员', role: 1 }
  ]

  var state = {
    user: storage.get('user', null),
    cart: storage.get('cart', null) || [],
    orders: storage.get('orders', null) || []
  }

  var listeners = []

  function notify() {
    storage.set('user', state.user)
    storage.set('cart', state.cart)
    storage.set('orders', state.orders)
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
      quantity = Math.max(1, Number(quantity) || 1)
      var found = null
      for (var i = 0; i < state.cart.length; i++) {
        if (state.cart[i].productId === product.id) {
          found = state.cart[i]
          break
        }
      }
      if (found) {
        found.quantity = Math.min(99, found.quantity + quantity)
      } else {
        state.cart.push({
          productId: product.id,
          name: product.name,
          price: product.price,
          emoji: product.emoji,
          hue: product.hue,
          image: product.image || '',
          stock: product.stock,
          quantity: Math.min(99, quantity)
        })
      }
      notify()
      return cart.count()
    },
    updateQuantity: function (productId, quantity) {
      var qty = Math.max(1, Math.min(99, Number(quantity) || 1))
      for (var i = 0; i < state.cart.length; i++) {
        if (state.cart[i].productId === Number(productId)) {
          state.cart[i].quantity = qty
          notify()
          return qty
        }
      }
      return 0
    },
    remove: function (productId) {
      state.cart = state.cart.filter(function (item) {
        return item.productId !== Number(productId)
      })
      notify()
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

  /* ---------------- 订单（本地模拟，接后端后换成接口） ---------------- */

  function nowIso() {
    return new Date().toISOString()
  }

  function nextOrderNo() {
    var d = new Date()
    function pad(value, len) {
      var text = String(value)
      while (text.length < len) text = '0' + text
      return text
    }
    return '' + d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2) +
      pad(d.getHours(), 2) + pad(d.getMinutes(), 2) + pad(d.getSeconds(), 2) +
      pad(Math.floor(Math.random() * 1000000), 6)
  }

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
    list: function (status) {
      return state.orders
        .filter(function (order) {
          return status === undefined || status === null || status === '' ||
            Number(order.status) === Number(status)
        })
        .slice()
        .sort(function (a, b) {
          return a.createdAt < b.createdAt ? 1 : -1
        })
    },
    find: function (orderNo) {
      for (var i = 0; i < state.orders.length; i++) {
        if (state.orders[i].orderNo === orderNo) return state.orders[i]
      }
      return null
    },
    create: function (info) {
      var items = cart.items().map(function (item) {
        return {
          productId: item.productId,
          productName: item.name,
          emoji: item.emoji,
          price: item.price,
          quantity: item.quantity,
          subtotal: item.price * item.quantity
        }
      })
      if (!items.length) {
        throw new Error('购物车是空的')
      }

      var order = {
        orderNo: nextOrderNo(),
        userId: state.user ? state.user.username : 'guest',
        totalAmount: cart.amount(),
        status: 10,
        receiverName: info.receiverName,
        receiverPhone: info.receiverPhone,
        receiverAddress: info.receiverAddress,
        remark: info.remark || '',
        createdAt: nowIso(),
        payTime: null,
        shipTime: null,
        finishTime: null,
        cancelTime: null,
        items: items
      }

      state.orders.push(order)
      cart.clear()
      notify()
      return order
    },
    pay: function (orderNo) {
      var order = orders.find(orderNo)
      if (!order) throw new Error('订单不存在')
      if (order.status !== 10) throw new Error('当前状态不能支付')
      order.status = 20
      order.payTime = nowIso()
      notify()
      return order
    },
    cancel: function (orderNo) {
      var order = orders.find(orderNo)
      if (!order) throw new Error('订单不存在')
      if (order.status !== 10) throw new Error('只有待支付的订单可以取消')
      order.status = 50
      order.cancelTime = nowIso()
      notify()
      return order
    },
    finish: function (orderNo) {
      var order = orders.find(orderNo)
      if (!order) throw new Error('订单不存在')
      if (order.status !== 30) throw new Error('只有已发货的订单可以确认收货')
      order.status = 40
      order.finishTime = nowIso()
      notify()
      return order
    }
  }

  global.ShopStore = {
    cart: cart,
    user: user,
    orders: orders,
    onChange: function (fn) {
      listeners.push(fn)
      return fn
    }
  }
})(window)
