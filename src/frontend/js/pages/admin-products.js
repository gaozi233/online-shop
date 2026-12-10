/**
 * 管理端 · 商品目录：#/admin/products
 */
;(function (global) {
  'use strict'

  var Api = global.ShopApi
  var Data = global.ShopData
  var Toast = global.ShopToast
  var Shell = global.ShopAdminShell
  var esc = Data.escapeHtml

  var SIZE = 10
  var state = { keyword: '', status: '', page: 1 }
  var records = []
  var editingId = null

  function shellHtml() {
    var options = Data.categories
      .filter(function (c) { return Number(c.id) !== 0 })
      .map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>' })
      .join('')

    return (
      '<div class="admin-page">' +
      '<div class="page-head"><h2>商品目录</h2><p id="adminSummary">加载中…</p></div>' +
      Shell.navHtml('products') +
      '<div class="admin-toolbar">' +
      '<input class="input" id="adminKeyword" placeholder="商品名关键字">' +
      '<select class="sort-select" id="adminStatus">' +
      '<option value="">全部状态</option><option value="1">已上架</option><option value="0">已下架</option>' +
      '</select>' +
      '<button class="btn ghost" type="button" id="adminSearch">查询</button>' +
      '<button class="btn primary" type="button" id="adminCreate">新增商品</button>' +
      '</div>' +
      '<div id="adminTable"></div>' +
      '<div class="pager" id="adminPager"></div>' +

      '<dialog class="admin-dialog" id="productDialog">' +
      '<form id="productForm" novalidate>' +
      '<h3 class="panel-title" id="productDialogTitle">新增商品</h3>' +
      '<div class="form-grid">' +
      '<label class="field"><span class="field-label">分类</span><select class="input" id="fCategory">' + options + '</select></label>' +
      '<label class="field"><span class="field-label">名称</span><input class="input" id="fName" maxlength="128"></label>' +
      '<label class="field"><span class="field-label">卖点</span><input class="input" id="fSubtitle" maxlength="255"></label>' +
      '<label class="field"><span class="field-label">价格（元）</span><input class="input" id="fPrice" type="number" min="0" step="0.01"></label>' +
      '<label class="field"><span class="field-label">库存</span><input class="input" id="fStock" type="number" min="0" step="1"></label>' +
      '<label class="field"><span class="field-label">图标（emoji）</span><input class="input" id="fEmoji" maxlength="8"></label>' +
      '<label class="field"><span class="field-label">色相 0–360</span><input class="input" id="fHue" type="number" min="0" max="360" step="1"></label>' +
      '<label class="field"><span class="field-label">状态</span><select class="input" id="fStatus"><option value="1">上架</option><option value="0">下架</option></select></label>' +
      '</div>' +
      '<label class="field"><span class="field-label">描述</span><textarea class="input admin-textarea" id="fDesc" rows="3"></textarea></label>' +
      '<div class="admin-dialog-actions">' +
      '<button class="btn ghost" type="button" id="productCancel">取消</button>' +
      '<button class="btn primary" type="submit">保存</button>' +
      '</div>' +
      '</form>' +
      '</dialog>' +
      '</div>'
    )
  }

  function statusPill(product) {
    return product.status === 1
      ? '<span class="pill on">上架</span>'
      : '<span class="pill off">下架</span>'
  }

  function rowsHtml() {
    return records.map(function (p) {
      return '<tr>' +
        '<td>' + p.id + '</td>' +
        '<td><div class="admin-name"><span class="admin-emoji">' + esc(p.emoji || '📦') + '</span>' +
        '<div><b>' + esc(p.name) + '</b><small>' + esc(p.subtitle || '') + '</small></div></div></td>' +
        '<td>' + esc(Data.categoryName(p.categoryId)) + '</td>' +
        '<td>¥' + Shell.money(p.price) + '</td>' +
        '<td>' + p.stock + '</td>' +
        '<td>' + p.sales + '</td>' +
        '<td>' + statusPill(p) + '</td>' +
        '<td class="admin-actions">' +
        '<button type="button" data-edit="' + p.id + '">编辑</button>' +
        '<button type="button" data-toggle="' + p.id + '">' + (p.status === 1 ? '下架' : '上架') + '</button>' +
        '<button type="button" class="danger" data-delete="' + p.id + '">删除</button>' +
        '</td>' +
        '</tr>'
    }).join('')
  }

  function render(container) {
    if (!Shell.guard(container)) return

    container.innerHTML = shellHtml()
    var refs = {
      summary: container.querySelector('#adminSummary'),
      table: container.querySelector('#adminTable'),
      pager: container.querySelector('#adminPager'),
      keyword: container.querySelector('#adminKeyword'),
      status: container.querySelector('#adminStatus'),
      dialog: container.querySelector('#productDialog'),
      form: container.querySelector('#productForm'),
      title: container.querySelector('#productDialogTitle'),
      f: {
        category: container.querySelector('#fCategory'),
        name: container.querySelector('#fName'),
        subtitle: container.querySelector('#fSubtitle'),
        price: container.querySelector('#fPrice'),
        stock: container.querySelector('#fStock'),
        emoji: container.querySelector('#fEmoji'),
        hue: container.querySelector('#fHue'),
        status: container.querySelector('#fStatus'),
        desc: container.querySelector('#fDesc')
      }
    }

    container.querySelector('#adminSearch').addEventListener('click', function () {
      state.keyword = refs.keyword.value.trim()
      state.status = refs.status.value
      state.page = 1
      load(container, refs)
    })

    refs.status.addEventListener('change', function () {
      state.status = refs.status.value
      state.page = 1
      load(container, refs)
    })

    refs.keyword.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter') return
      event.preventDefault()
      state.keyword = refs.keyword.value.trim()
      state.page = 1
      load(container, refs)
    })

    container.querySelector('#adminCreate').addEventListener('click', function () {
      openDialog(refs, null)
    })

    container.querySelector('#productCancel').addEventListener('click', function () {
      refs.dialog.close()
    })

    refs.form.addEventListener('submit', function (event) {
      event.preventDefault()
      save(container, refs)
    })

    refs.pager.addEventListener('click', function (event) {
      var btn = event.target.closest('[data-page]')
      if (!btn) return
      state.page = Number(btn.getAttribute('data-page'))
      load(container, refs)
    })

    refs.table.addEventListener('click', function (event) {
      var edit = event.target.closest('[data-edit]')
      if (edit) {
        var target = findById(Number(edit.getAttribute('data-edit')))
        if (target) openDialog(refs, target)
        return
      }

      var toggle = event.target.closest('[data-toggle]')
      if (toggle) {
        var item = findById(Number(toggle.getAttribute('data-toggle')))
        if (!item) return
        var next = item.status === 1 ? 0 : 1
        Api.put('/admin/products/' + item.id + '/status?status=' + next)
          .then(function () {
            Toast.show(next === 1 ? '已上架' : '已下架', 'success')
            load(container, refs)
          })
          .catch(function (error) {
            Toast.show(error.message || '操作失败', 'warn')
          })
        return
      }

      var del = event.target.closest('[data-delete]')
      if (del) {
        var product = findById(Number(del.getAttribute('data-delete')))
        if (!product) return
        if (!global.confirm('确定删除「' + product.name + '」？删除后前台不可见。')) return
        Api.del('/admin/products/' + product.id)
          .then(function () {
            Toast.show('已删除', 'success')
            load(container, refs)
          })
          .catch(function (error) {
            Toast.show(error.message || '删除失败', 'warn')
          })
      }
    })

    load(container, refs)
  }

  function findById(id) {
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === id) return records[i]
    }
    return null
  }

  function load(container, refs) {
    refs.table.innerHTML = '<div class="state"><div class="state-emoji">⏳</div><p class="state-title">加载中…</p></div>'
    refs.pager.innerHTML = ''

    var params = ['page=' + state.page, 'size=' + SIZE]
    if (state.keyword) params.push('keyword=' + encodeURIComponent(state.keyword))
    if (state.status !== '') params.push('status=' + state.status)

    Api.get('/admin/products?' + params.join('&'))
      .then(function (page) {
        if (!document.body.contains(refs.table)) return
        records = page.records || []
        refs.summary.innerHTML = '共 <b>' + page.total + '</b> 件商品'
        if (!records.length) {
          refs.table.innerHTML = '<div class="state"><div class="state-emoji">📦</div>' +
            '<p class="state-title">没有符合条件的商品</p></div>'
          return
        }
        refs.table.innerHTML = '<table class="admin-table"><thead><tr>' +
          '<th>ID</th><th>商品</th><th>分类</th><th>价格</th><th>库存</th><th>销量</th><th>状态</th><th>操作</th>' +
          '</tr></thead><tbody>' + rowsHtml() + '</tbody></table>'
        refs.pager.innerHTML = Shell.pagerHtml(page.page, page.total, SIZE)
      })
      .catch(function (error) {
        refs.table.innerHTML = '<div class="state"><div class="state-emoji">⚠️</div>' +
          '<p class="state-title">' + esc(error.message || '加载失败') + '</p></div>'
      })
  }

  function openDialog(refs, product) {
    editingId = product ? product.id : null
    refs.title.textContent = product ? '编辑商品' : '新增商品'
    refs.f.category.value = product ? product.categoryId : (Data.categories[1] ? Data.categories[1].id : 1)
    refs.f.name.value = product ? product.name : ''
    refs.f.subtitle.value = product ? product.subtitle || '' : ''
    refs.f.price.value = product ? product.price : ''
    refs.f.stock.value = product ? product.stock : ''
    refs.f.emoji.value = product ? product.emoji || '' : '📦'
    refs.f.hue.value = product ? product.hue : 210
    refs.f.status.value = product ? String(product.status) : '1'
    refs.f.desc.value = product ? product.description || '' : ''
    refs.dialog.showModal()
  }

  function save(container, refs) {
    var body = {
      categoryId: Number(refs.f.category.value),
      name: refs.f.name.value.trim(),
      subtitle: refs.f.subtitle.value.trim(),
      price: Number(refs.f.price.value),
      stock: Number(refs.f.stock.value),
      emoji: refs.f.emoji.value.trim() || '📦',
      hue: Number(refs.f.hue.value) || 210,
      description: refs.f.desc.value.trim(),
      status: Number(refs.f.status.value)
    }

    if (!body.name) return Toast.show('请填写商品名称', 'warn')
    if (!(body.price >= 0)) return Toast.show('价格不能为空或负数', 'warn')
    if (!(body.stock >= 0)) return Toast.show('库存不能为空或负数', 'warn')

    var task = editingId
      ? Api.put('/admin/products/' + editingId, body)
      : Api.post('/admin/products', body)

    task.then(function () {
      refs.dialog.close()
      Toast.show(editingId ? '已保存' : '已新增', 'success')
      load(container, refs)
    }).catch(function (error) {
      Toast.show(error.message || '保存失败', 'warn')
    })
  }

  global.ShopAdminProducts = { render: render }
})(window)
