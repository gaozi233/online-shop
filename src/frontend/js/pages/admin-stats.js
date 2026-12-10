/**
 * 管理端 · 销售统计：#/admin/stats
 */
;(function (global) {
  'use strict'

  var Api = global.ShopApi
  var Shell = global.ShopAdminShell
  var esc = global.ShopData.escapeHtml

  var state = { from: '', to: '' }

  function shellHtml() {
    state.from = state.from || Shell.today(-6)
    state.to = state.to || Shell.today()

    return (
      '<div class="admin-page">' +
      '<div class="page-head"><h2>销售统计</h2><p id="statsRange">统计口径：已支付及之后的订单，按支付时间归属</p></div>' +
      Shell.navHtml('stats') +
      '<div class="admin-toolbar">' +
      '<input class="input date-input" id="statsFrom" type="date" value="' + state.from + '">' +
      '<span class="toolbar-tilde">~</span>' +
      '<input class="input date-input" id="statsTo" type="date" value="' + state.to + '">' +
      '<button class="btn ghost" type="button" id="statsSearch">查询</button>' +
      '</div>' +
      '<div class="stat-cards" id="statCards"></div>' +
      '<section class="panel"><h3 class="panel-title">每日销售额</h3><div id="statChart" class="bar-chart"></div></section>' +
      '<section class="panel"><h3 class="panel-title">热销 Top 10</h3><div id="statTop"></div></section>' +
      '</div>'
    )
  }

  function render(container) {
    if (!Shell.guard(container)) return

    container.innerHTML = shellHtml()
    var refs = {
      from: container.querySelector('#statsFrom'),
      to: container.querySelector('#statsTo'),
      cards: container.querySelector('#statCards'),
      chart: container.querySelector('#statChart'),
      top: container.querySelector('#statTop')
    }

    container.querySelector('#statsSearch').addEventListener('click', function () {
      state.from = refs.from.value
      state.to = refs.to.value
      load(refs)
    })

    load(refs)
  }

  function load(refs) {
    refs.cards.innerHTML = '<div class="state"><div class="state-emoji">⏳</div><p class="state-title">统计中…</p></div>'
    refs.chart.innerHTML = ''
    refs.top.innerHTML = ''

    var range = 'from=' + (state.from || '') + '&to=' + (state.to || '')

    Promise.all([
      Api.get('/admin/stats/summary?' + range),
      Api.get('/admin/stats/daily?' + range),
      Api.get('/admin/stats/top-products?' + range + '&limit=10')
    ]).then(function (results) {
      if (!document.body.contains(refs.cards)) return
      paintCards(refs, results[0] || {})
      paintChart(refs, results[1] || [])
      paintTop(refs, results[2] || [])
    }).catch(function (error) {
      refs.cards.innerHTML = '<div class="state"><div class="state-emoji">⚠️</div>' +
        '<p class="state-title">' + esc(error.message || '统计失败') + '</p></div>'
    })
  }

  function paintCards(refs, summary) {
    var cards = [
      { label: '订单数', value: summary.orderCount || 0, unit: '笔' },
      { label: '销售额', value: '¥' + Shell.money(summary.salesAmount), unit: '' },
      { label: '客单价', value: '¥' + Shell.money(summary.avgAmount), unit: '' }
    ]
    refs.cards.innerHTML = cards.map(function (card) {
      return '<div class="stat-card"><span class="stat-label">' + card.label + '</span>' +
        '<b class="stat-value">' + card.value + '</b>' +
        (card.unit ? '<span class="stat-unit">' + card.unit + '</span>' : '') +
        '</div>'
    }).join('')
  }

  function paintChart(refs, rows) {
    if (!rows.length) {
      refs.chart.innerHTML = '<p class="state-sub">这段时间没有已支付的订单</p>'
      return
    }

    var max = 0
    rows.forEach(function (row) {
      max = Math.max(max, Number(row.salesAmount) || 0)
    })

    refs.chart.innerHTML = rows.map(function (row) {
      var amount = Number(row.salesAmount) || 0
      var height = max === 0 ? 0 : Math.max(4, Math.round(amount / max * 100))
      return '<div class="bar-item" title="' + row.statDate + '：¥' + Shell.money(amount) + ' / ' + row.orderCount + ' 笔">' +
        '<span class="bar-value">¥' + Shell.money(amount) + '</span>' +
        '<span class="bar" style="height:' + height + '%"></span>' +
        '<span class="bar-label">' + String(row.statDate).slice(5) + '</span>' +
        '</div>'
    }).join('')
  }

  function paintTop(refs, rows) {
    if (!rows.length) {
      refs.top.innerHTML = '<p class="state-sub">这段时间没有销售记录</p>'
      return
    }

    refs.top.innerHTML = '<table class="admin-table"><thead><tr>' +
      '<th>排名</th><th>商品</th><th>销量</th><th>销售额</th></tr></thead><tbody>' +
      rows.map(function (row, index) {
        return '<tr><td>' + (index + 1) + '</td><td>' + esc(row.productName) + '</td>' +
          '<td>' + row.quantity + '</td><td>¥' + Shell.money(row.amount) + '</td></tr>'
      }).join('') + '</tbody></table>'
  }

  global.ShopAdminStats = { render: render }
})(window)
