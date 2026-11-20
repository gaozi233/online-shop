/**
 * 首页：筛选 / 排序 / 分页 / 商品网格
 * 状态以地址栏 query 为来源（http 打开时），file:// 直接打开时只存在内存里。
 */
;(function (global) {
  'use strict'

  var doc = document
  var Data = global.ShopData
  var Store = global.ShopStore
  var toast = global.ShopUI.toast
  var esc = Data.escapeHtml

  var SIZE = 12

  var state = { keyword: '', categoryId: 0, sort: 'default', page: 1 }

  var chipsEl = doc.getElementById('chips')
  var listArea = doc.getElementById('listArea')
  var pagerEl = doc.getElementById('pager')
  var listSub = doc.getElementById('listSub')
  var sortSelect = doc.getElementById('sortSelect')
  var resetBtn = doc.getElementById('resetBtn')
  var searchInput = doc.getElementById('searchInput')

  /* ---------------- 地址栏同步 ---------------- */
  function readUrl() {
    if (!global.URLSearchParams) return
    var query = new URLSearchParams(global.location.search)
    state.keyword = query.get('keyword') || ''
    state.categoryId = Number(query.get('categoryId')) || 0
    state.sort = query.get('sort') || 'default'
    state.page = Math.max(1, Number(query.get('page')) || 1)
  }

  function syncUrl() {
    if (global.location.protocol === 'file:') return
    if (!global.history || typeof global.history.replaceState !== 'function') return
    var query = new URLSearchParams()
    if (state.keyword) query.set('keyword', state.keyword)
    if (state.categoryId) query.set('categoryId', String(state.categoryId))
    if (state.sort !== 'default') query.set('sort', state.sort)
    if (state.page > 1) query.set('page', String(state.page))
    var qs = query.toString()
    global.history.replaceState(null, '', qs ? '?' + qs : global.location.pathname)
  }

  /* ---------------- 渲染 ---------------- */
  function hasFilter() {
    return !!state.keyword || state.categoryId !== 0 || state.sort !== 'default'
  }

  function renderChips() {
    chipsEl.innerHTML = Data.categories
      .map(function (category) {
        var active = category.id === state.categoryId
        return (
          '<button class="chip' + (active ? ' active' : '') + '" type="button" data-category="' +
          category.id + '">' + esc(category.name) + '</button>'
        )
      })
      .join('')
    resetBtn.hidden = !hasFilter()
  }

  function cardHtml(product) {
    var badge = ''
    if (product.stock === 0) {
      badge = '<span class="badge warn">暂时缺货</span>'
    } else if (product.stock <= 5) {
      badge = '<span class="badge warn">仅剩 ' + product.stock + ' 件</span>'
    } else if (product.sales >= 300) {
      badge = '<span class="badge hot">热卖</span>'
    }

    var soldOut = product.stock === 0
    var thumbStyle =
      'background-image:linear-gradient(135deg,hsl(' +
      product.hue +
      ' 84% 96%),hsl(' +
      product.hue +
      ' 60% 85%))'

    return (
      '<article class="card' + (soldOut ? ' is-sold-out' : '') + '">' +
      '<div class="thumb" style="' + thumbStyle + '" data-detail="' + product.id + '">' +
      '<span class="thumb-shine" aria-hidden="true"></span>' +
      '<span class="emoji" aria-hidden="true">' + esc(product.emoji) + '</span>' +
      badge +
      '</div>' +
      '<div class="card-body">' +
      '<h3 class="card-name" title="' + esc(product.name) + '" data-detail="' + product.id + '">' +
      esc(product.name) +
      '</h3>' +
      '<p class="card-sub">' + esc(product.subtitle) + '</p>' +
      '<div class="price-row">' +
      '<span class="price"><i>¥</i>' + Number(product.price).toFixed(2) + '</span>' +
      '<span class="sales">已售 ' + product.sales + '</span>' +
      '</div>' +
      '<button class="add-btn" type="button" data-add="' + product.id + '"' +
      (soldOut ? ' disabled' : '') + '>' +
      (soldOut ? '暂时缺货' : '加入购物车') +
      '</button>' +
      '</div>' +
      '</article>'
    )
  }

  function skeletonHtml(count) {
    var cells = ''
    for (var i = 0; i < count; i++) cells += '<div class="skeleton-card"></div>'
    return '<div class="grid">' + cells + '</div>'
  }

  function emptyHtml() {
    if (hasFilter()) {
      return (
        '<div class="state">' +
        '<div class="state-emoji">🔍</div>' +
        '<p class="state-title">没有找到相关商品</p>' +
        '<p class="state-sub">换个关键词，或者看看其它分类</p>' +
        '<button class="btn ghost" type="button" data-action="reset">查看全部商品</button>' +
        '</div>'
      )
    }
    return (
      '<div class="state">' +
      '<div class="state-emoji">🛍️</div>' +
      '<p class="state-title">商品正在上架中</p>' +
      '<p class="state-sub">稍后再来看看吧</p>' +
      '</div>'
    )
  }

  function errorHtml(message) {
    return (
      '<div class="state">' +
      '<div class="state-emoji">⚠️</div>' +
      '<p class="state-title">' + esc(message || '商品加载失败，请稍后重试') + '</p>' +
      '<button class="btn ghost" type="button" data-action="retry">重新加载</button>' +
      '</div>'
    )
  }

  function pageItems(current, totalPages) {
    var items = []
    if (totalPages <= 7) {
      for (var i = 1; i <= totalPages; i++) items.push(i)
      return items
    }
    items.push(1)
    var start = Math.max(2, current - 1)
    var end = Math.min(totalPages - 1, current + 1)
    if (start > 2) items.push('...')
    for (var p = start; p <= end; p++) items.push(p)
    if (end < totalPages - 1) items.push('...')
    items.push(totalPages)
    return items
  }

  function renderPager(total) {
    var totalPages = Math.ceil(total / SIZE)
    if (totalPages <= 1) {
      pagerEl.innerHTML = ''
      return
    }

    var html =
      '<button class="page-btn" type="button" data-page="' + (state.page - 1) + '"' +
      (state.page === 1 ? ' disabled' : '') + '>上一页</button>'

    pageItems(state.page, totalPages).forEach(function (item) {
      if (item === '...') {
        html += '<span class="page-ellipsis">…</span>'
        return
      }
      html +=
        '<button class="page-btn' + (item === state.page ? ' active' : '') +
        '" type="button" data-page="' + item + '">' + item + '</button>'
    })

    html +=
      '<button class="page-btn" type="button" data-page="' + (state.page + 1) + '"' +
      (state.page === totalPages ? ' disabled' : '') + '>下一页</button>'

    pagerEl.innerHTML = html
  }

  /* ---------------- 加载 ---------------- */
  var loadToken = 0

  function load() {
    var token = ++loadToken
    listArea.innerHTML = skeletonHtml(8)
    listSub.textContent = '正在挑选商品…'
    pagerEl.innerHTML = ''

    Data.queryProducts({
      keyword: state.keyword,
      categoryId: state.categoryId,
      sort: state.sort,
      page: state.page,
      size: SIZE
    })
      .then(function (result) {
        if (token !== loadToken) return

        var records = result.records || []
        var total = Number(result.total) || 0
        var totalPages = Math.ceil(total / SIZE)

        // 数据变少后页码可能越界，回到最后一页
        if (!records.length && total > 0 && state.page > totalPages) {
          state.page = totalPages
          syncUrl()
          renderPager(total)
          load()
          return
        }

        if (!records.length) {
          listArea.innerHTML = emptyHtml()
          listSub.textContent = '共 0 件商品'
          renderPager(0)
          return
        }

        listArea.innerHTML = '<div class="grid">' + records.map(cardHtml).join('') + '</div>'
        listSub.innerHTML =
          '共 <b>' + total + '</b> 件商品' +
          (state.keyword ? '，关键词「' + esc(state.keyword) + '」' : '')
        renderPager(total)
      })
      .catch(function (error) {
        if (token !== loadToken) return
        listArea.innerHTML = errorHtml(error && error.message)
        listSub.textContent = ''
      })
  }

  /* ---------------- 状态控制 ---------------- */
  function syncControls() {
    if (sortSelect.value !== state.sort) sortSelect.value = state.sort
    if (doc.activeElement !== searchInput && searchInput.value !== state.keyword) {
      searchInput.value = state.keyword
    }
    renderChips()
  }

  function applyFilters(patch) {
    patch = patch || {}
    var filterChanged =
      patch.keyword !== undefined ||
      patch.categoryId !== undefined ||
      patch.sort !== undefined

    if (patch.keyword !== undefined) state.keyword = String(patch.keyword || '').trim()
    if (patch.categoryId !== undefined) state.categoryId = Number(patch.categoryId) || 0
    if (patch.sort !== undefined) state.sort = patch.sort || 'default'
    if (patch.page !== undefined) state.page = Math.max(1, Number(patch.page) || 1)
    else if (filterChanged) state.page = 1

    syncUrl()
    syncControls()
    load()
  }

  function resetAll() {
    state.keyword = ''
    state.categoryId = 0
    state.sort = 'default'
    state.page = 1
    syncUrl()
    syncControls()
    load()
  }

  /* ---------------- 事件 ---------------- */
  chipsEl.addEventListener('click', function (event) {
    var chip = event.target.closest('[data-category]')
    if (chip) applyFilters({ categoryId: chip.getAttribute('data-category') })
  })

  resetBtn.addEventListener('click', resetAll)

  // 点左上角品牌：回到默认列表，不跳转、不刷新页面
  var brandLink = doc.getElementById('brandLink')
  if (brandLink) {
    brandLink.addEventListener('click', function (event) {
      event.preventDefault()
      resetAll()
      global.scrollTo({ top: 0, behavior: 'smooth' })
    })
  }

  sortSelect.addEventListener('change', function () {
    applyFilters({ sort: sortSelect.value })
  })

  pagerEl.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-page]')
    if (btn) applyFilters({ page: btn.getAttribute('data-page') })
  })

  listArea.addEventListener('click', function (event) {
    var addBtn = event.target.closest('[data-add]')
    if (addBtn) {
      var product = Data.findProduct(addBtn.getAttribute('data-add'))
      if (!product) return
      Store.cart.add(product)
      toast('已加入购物车：' + product.name, 'success')
      return
    }

    var action = event.target.closest('[data-action]')
    if (action) {
      if (action.getAttribute('data-action') === 'reset') resetAll()
      else load()
      return
    }

    if (event.target.closest('[data-detail]')) {
      toast('商品详情页开发中', 'info')
    }
  })

  global.addEventListener('popstate', function () {
    readUrl()
    syncControls()
    load()
  })

  /* ---------------- 启动 ---------------- */
  readUrl()
  syncControls()
  load()

  global.ShopHome = { applyFilters: applyFilters, resetAll: resetAll }
})(window)
