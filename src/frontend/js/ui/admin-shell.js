/**
 * 管理后台共用：权限守卫 + 二级导航 + 小工具
 */
;(function (global) {
  'use strict'

  var Store = global.ShopStore
  var esc = global.ShopData.escapeHtml

  function stateHtml(emoji, title, sub, withLogin) {
    return '<div class="home"><div class="state">' +
      '<div class="state-emoji">' + emoji + '</div>' +
      '<p class="state-title">' + esc(title) + '</p>' +
      '<p class="state-sub">' + esc(sub || '') + '</p>' +
      (withLogin
        ? '<button class="btn primary" type="button" data-login>去登录</button>'
        : '<a class="btn ghost" href="#/">回到前台</a>') +
      '</div></div>'
  }

  function navHtml(active) {
    var items = [
      { key: 'products', label: '商品目录', href: '#/admin/products' },
      { key: 'orders', label: '订单管理', href: '#/admin/orders' },
      { key: 'stats', label: '销售统计', href: '#/admin/stats' }
    ]
    return '<div class="admin-nav">' + items.map(function (item) {
      return '<a class="admin-tab' + (item.key === active ? ' active' : '') + '" href="' + item.href + '">' +
        item.label + '</a>'
    }).join('') + '<a class="admin-tab back" href="#/">← 回前台</a></div>'
  }

  function guard(container) {
    if (!Store.user.isLoggedIn()) {
      container.innerHTML = stateHtml('🔒', '请先登录', '管理后台需要管理员账号', true)
      container.querySelector('[data-login]').addEventListener('click', function () {
        global.ShopHeader.openAuth('login')
      })
      return false
    }
    if (!Store.user.isAdmin()) {
      container.innerHTML = stateHtml('🚫', '没有管理员权限', '请用 admin / Admin@123456 登录', true)
      container.querySelector('[data-login]').addEventListener('click', function () {
        global.ShopHeader.openAuth('login')
      })
      return false
    }
    return true
  }

  function money(value) {
    return Number(value || 0).toFixed(2)
  }

  function fmt(iso) {
    if (!iso) return '—'
    var d = new Date(iso)
    if (isNaN(d.getTime())) return String(iso)
    function pad(n) {
      return n < 10 ? '0' + n : String(n)
    }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes())
  }

  function today(offsetDays) {
    var d = new Date()
    if (offsetDays) d.setDate(d.getDate() + offsetDays)
    function pad(n) {
      return n < 10 ? '0' + n : String(n)
    }
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  }

  function pageItems(current, totalPages) {
    var items = []
    var i
    if (totalPages <= 7) {
      for (i = 1; i <= totalPages; i++) items.push(i)
      return items
    }
    items.push(1)
    var start = Math.max(2, current - 1)
    var end = Math.min(totalPages - 1, current + 1)
    if (start > 2) items.push('...')
    for (i = start; i <= end; i++) items.push(i)
    if (end < totalPages - 1) items.push('...')
    items.push(totalPages)
    return items
  }

  function pagerHtml(page, total, size) {
    var totalPages = Math.ceil(total / size)
    if (totalPages <= 1) return ''
    var html = '<button class="page-btn" type="button" data-page="' + (page - 1) + '"' +
      (page === 1 ? ' disabled' : '') + '>上一页</button>'
    pageItems(page, totalPages).forEach(function (item) {
      if (item === '...') {
        html += '<span class="page-ellipsis">…</span>'
        return
      }
      html += '<button class="page-btn' + (item === page ? ' active' : '') +
        '" type="button" data-page="' + item + '">' + item + '</button>'
    })
    html += '<button class="page-btn" type="button" data-page="' + (page + 1) + '"' +
      (page === totalPages ? ' disabled' : '') + '>下一页</button>'
    return html
  }

  global.ShopAdminShell = {
    stateHtml: stateHtml,
    navHtml: navHtml,
    guard: guard,
    money: money,
    fmt: fmt,
    today: today,
    pagerHtml: pagerHtml
  }
})(window)
