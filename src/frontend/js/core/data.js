/**
 * 商品数据（纯前端）
 * ------------------------------------------------------------
 * 首次访问用下面的默认数据；管理员改动后会存进 localStorage（键：yunshi:products）。
 *
 * 往 products 里加一条就是一件新商品：
 *   id          唯一编号（数字）
 *   categoryId  所属分类，对应 categories 里的 id
 *   name        商品名，卡片标题最多两行
 *   subtitle    卖点短句
 *   price       单价（元）
 *   stock       库存，0 显示「暂时缺货」，≤5 显示「仅剩 N 件」
 *   sales       已售数量，用于销量排序与「热卖」角标
 *   emoji       缩略图占位图标
 *   hue         缩略图渐变色相，0–360
 *   image       可选，真实图片地址（有就优先用图）
 */
;(function (global) {
  'use strict'

  var storage = global.ShopStorage

  var categories = [
    { id: 0, name: '全部' },
    { id: 1, name: '外设' },
    { id: 2, name: '数码' },
    { id: 3, name: '家居' },
    { id: 4, name: '图书' }
  ]

  var products = storage.get('products', null) || []

  var SORTERS = {
    price_asc: function (a, b) {
      return a.price - b.price
    },
    price_desc: function (a, b) {
      return b.price - a.price
    },
    sales: function (a, b) {
      return b.sales - a.sales
    }
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function findProduct(id) {
    var target = Number(id)
    for (var i = 0; i < products.length; i++) {
      if (products[i].id === target) return products[i]
    }
    return null
  }

  function categoryName(id) {
    var target = Number(id)
    for (var i = 0; i < categories.length; i++) {
      if (categories[i].id === target) return categories[i].name
    }
    return ''
  }

  /** 商品改动后调用，写入 localStorage */
  function saveProducts() {
    storage.set('products', products)
  }

  /**
   * 查询商品列表（本地筛选 + 分页）
   * @param {{keyword?:string, categoryId?:number, sort?:string, page?:number, size?:number}} options
   * @returns {Promise<{records:Array, total:number, page:number, size:number}>}
   */
  function queryProducts(options) {
    options = options || {}
    var keyword = String(options.keyword || '').trim().toLowerCase()
    var categoryId = Number(options.categoryId) || 0
    var sort = options.sort || 'default'
    var page = Math.max(1, Number(options.page) || 1)
    var size = Number(options.size) || 12

    var list = products.slice()
    if (categoryId) {
      list = list.filter(function (p) {
        return p.categoryId === categoryId
      })
    }
    if (keyword) {
      list = list.filter(function (p) {
        return (p.name + ' ' + p.subtitle).toLowerCase().indexOf(keyword) !== -1
      })
    }
    if (SORTERS[sort]) list = list.slice().sort(SORTERS[sort])

    var total = list.length
    var start = (page - 1) * size

    return new Promise(function (resolve) {
      // 保留一点延迟，骨架屏才有展示机会
      setTimeout(function () {
        resolve({
          records: list.slice(start, start + size),
          total: total,
          page: page,
          size: size
        })
      }, 180)
    })
  }

  global.ShopData = {
    categories: categories,
    products: products,
    escapeHtml: escapeHtml,
    findProduct: findProduct,
    categoryName: categoryName,
    saveProducts: saveProducts,
    queryProducts: queryProducts
  }
})(window)
