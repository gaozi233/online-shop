/**
 * 首页：分类 / 排序 / 分页 / 商品网格
 * 筛选条件放在 hash 的 query 里（#/?keyword=xx&page=2），刷新和前进后退都能还原。
 */
;(function (global) {
  'use strict'

  var Data = global.ShopData
  var Store = global.ShopStore
  var Toast = global.ShopToast
  var Router = global.ShopRouter
  var esc = Data.escapeHtml

  var SIZE = 12

  /* ---------------- 状态 ---------------- */
  function readState(query) {
    return {
      keyword: String(query.keyword || '').trim(),
      categoryId: Number(query.categoryId) || 0,
      sort: query.sort || 'default',
      page: Math.max(1, Number(query.page) || 1)
    }
  }

  function withState(state, patch) {
    var next = {
      keyword: state.keyword,
      categoryId: state.categoryId,
      sort: state.sort,
      page: state.page
    }
    for (var key in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) next[key] = patch[key]
    }
    return next
  }

  function buildPath(state) {
    var parts = []
    if (state.keyword) parts.push('keyword=' + encodeURIComponent(state.keyword))
    if (state.categoryId) parts.push('categoryId=' + state.categoryId)
    if (state.sort && state.sort !== 'default') parts.push('sort=' + state.sort)
    if (state.page > 1) parts.push('page=' + state.page)
    return '/' + (parts.length ? '?' + parts.join('&') : '')
  }

  function hasFilter(state) {
    return !!state.keyword || state.categoryId !== 0 || state.sort !== 'default'
  }

  /* ---------------- 片段 ---------------- */
  function optionHtml(value, label, current) {
    return '<option value="' + value + '"' + (value === current ? ' selected' : '') + '>' + label + '</option>'
  }

  function chipsHtml(state) {
    return Data.categories
      .map(function (category) {
        var active = category.id === state.categoryId
        return (
          '<button class="chip' + (active ? ' active' : '') + '" type="button" data-category="' +
          category.id + '">' + esc(category.name) + '</button>'
        )
      })
      .join('')
  }

  function shellHtml(state) {
    return (
      '<div class="home">' +
      '<div class="list-head">' +
      '<div>' +
      '<h2 class="list-title">为你精选</h2>' +
      '<p class="list-sub" id="listSub">正在挑选商品…</p>' +
      '</div>' +
      '<label class="sort-wrap">' +
      '<select class="sort-select" id="sortSelect" aria-label="排序方式">' +
      optionHtml('default', '综合排序', state.sort) +
      optionHtml('price_asc', '价格从低到高', state.sort) +
      optionHtml('price_desc', '价格从高到低', state.sort) +
      optionHtml('sales', '销量优先', state.sort) +
      '</select>' +
      '<svg class="sort-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>' +
      '</label>' +
      '</div>' +
      '<div class="filters">' +
      '<div class="chips" id="chips">' + chipsHtml(state) + '</div>' +
      '<button class="reset" type="button" id="resetBtn"' + (hasFilter(state) ? '' : ' hidden') + '>清除筛选</button>' +
      '</div>' +
      '<div id="listArea" aria-live="polite"></div>' +
      '<nav class="pager" id="pager" aria-label="分页"></nav>' +
      '</div>'
    )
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
    var visual = product.image
      ? '<img class="thumb-img" src="' + esc(product.image) + '" alt="" loading="lazy">'
      : '<span class="emoji" aria-hidden="true">' + esc(product.emoji) + '</span>'

    return (
      '<article class="card' + (soldOut ? ' is-sold-out' : '') + '">' +
      '<div class="thumb" style="background-image:linear-gradient(135deg,hsl(' + product.hue +
      ' 84% 96%),hsl(' + product.hue + ' 60% 85%))" data-detail="' + product.id + '">' +
      '<span class="thumb-shine" aria-hidden="true"></span>' +
      visual +
      badge +
      '</div>' +
      '<div class="card-body">' +
      '<h3 class="card-name" title="' + esc(product.name) + '" data-detail="' + product.id + '">' +
      esc(product.name) + '</h3>' +
      '<p class="card-sub">' + esc(product.subtitle) + '</p>' +
      '<div class="price-row">' +
      '<span class="price"><i>¥</i>' + Number(product.price).toFixed(2) + '</span>' +
      '<span class="sales">已售 ' + product.sales + '</span>' +
      '</div>' +
      '<button class="add-btn" type="button" data-add="' + product.id + '"' +
      (soldOut ? ' disabled' : '') + '>' + (soldOut ? '暂时缺货' : '加入购物车') + '</button>' +
      '</div>' +
      '</article>'
    )
  }

  function skeletonHtml(count) {
    var cells = ''
    for (var i = 0; i < count; i++) cells += '<div class="skeleton-card"></div>'
    return '<div class="grid">' + cells + '</div>'
  }

  function emptyHtml(state) {
    if (hasFilter(state)) {
      return (
        '<div class="state">' +
        '<div class="state-emoji">🔍</div>' +
        '<p class="state-title">没有找到相关商品</p>' +
        '<p class="state-sub">换个关键词，或者看看其它分类</p>' +
        '<a class="btn ghost" href="#/">查看全部商品</a>' +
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

  function pagerHtml(state, total) {
    var totalPages = Math.ceil(total / SIZE)
    if (totalPages <= 1) return ''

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

    return html
  }

  /* ---------------- 页面 ---------------- */
  function render(container, ctx) {
    var state = readState(ctx.query)
    container.innerHTML = shellHtml(state)

    var refs = {
      sub: container.querySelector('#listSub'),
      chips: container.querySelector('#chips'),
      reset: container.querySelector('#resetBtn'),
      list: container.querySelector('#listArea'),
      pager: container.querySelector('#pager'),
      sort: container.querySelector('#sortSelect')
    }

    function search(patch) {
      Router.replace(buildPath(withState(state, patch)))
    }

    refs.chips.addEventListener('click', function (event) {
      var chip = event.target.closest('[data-category]')
      if (!chip) return
      search({ categoryId: Number(chip.getAttribute('data-category')), page: 1 })
    })

    refs.reset.addEventListener('click', function () {
      Router.replace('/')
    })

    refs.sort.addEventListener('change', function () {
      search({ sort: refs.sort.value, page: 1 })
    })

    refs.pager.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-page]')
      if (btn) search({ page: Number(btn.getAttribute('data-page')) })
    })

    refs.list.addEventListener('click', function (event) {
      var addBtn = event.target.closest('[data-add]')
      if (addBtn) {
        if (!Store.user.isLoggedIn()) {
          Toast.show('请先登录再加入购物车', 'warn')
          global.ShopHeader.openAuth('login')
          return
        }
        addBtn.disabled = true
        Store.cart.add(addBtn.getAttribute('data-add'), 1)
          .then(function () {
            Toast.show('已加入购物车', 'success')
          })
          .catch(function (error) {
            Toast.show(error.message || '加入失败', 'warn')
          })
          .then(function () {
            addBtn.disabled = false
          })
        return
      }

      var action = event.target.closest('[data-action]')
      if (action) {
        load()
        return
      }

      var detail = event.target.closest('[data-detail]')
      if (detail) {
        Router.go('/products/' + detail.getAttribute('data-detail'))
      }
    })

    load()

    function load() {
      refs.list.innerHTML = skeletonHtml(8)
      refs.sub.textContent = '正在挑选商品…'
      refs.pager.innerHTML = ''

      Data.queryProducts({
        keyword: state.keyword,
        categoryId: state.categoryId,
        sort: state.sort,
        page: state.page,
        size: SIZE
      })
        .then(function (result) {
          if (!document.body.contains(refs.list)) return

          var records = result.records || []
          var total = Number(result.total) || 0
          var totalPages = Math.ceil(total / SIZE)

          // 数据变少导致页码越界时回到最后一页
          if (!records.length && total > 0 && state.page > totalPages) {
            Router.replace(buildPath(withState(state, { page: totalPages })))
            return
          }

          if (!records.length) {
            refs.list.innerHTML = emptyHtml(state)
            refs.sub.textContent = '共 0 件商品'
            return
          }

          refs.list.innerHTML = '<div class="grid">' + records.map(cardHtml).join('') + '</div>'
          refs.sub.innerHTML =
            '共 <b>' + total + '</b> 件商品' +
            (state.keyword ? '，关键词「' + esc(state.keyword) + '」' : '')
          refs.pager.innerHTML = pagerHtml(state, total)
        })
        .catch(function (error) {
          if (!document.body.contains(refs.list)) return
          refs.list.innerHTML =
            '<div class="state">' +
            '<div class="state-emoji">⚠️</div>' +
            '<p class="state-title">' + esc((error && error.message) || '商品加载失败，请稍后重试') + '</p>' +
            '<button class="btn ghost" type="button" data-action="retry">重新加载</button>' +
            '</div>'
          refs.sub.textContent = ''
        })
    }
  }

  global.ShopHome = { render: render }
})(window)
