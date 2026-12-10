/**
 * 商品与分类数据（来自后端接口）
 */
;(function (global) {
  'use strict'

  var api = global.ShopApi

  // 保持同一个数组引用，页面直接读 ShopData.categories
  var categories = [{ id: 0, name: '全部' }]

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function loadCategories() {
    return api.get('/categories').then(function (list) {
      categories.length = 0
      categories.push({ id: 0, name: '全部' })
      ;(list || []).forEach(function (item) {
        categories.push(item)
      })
      return categories
    })
  }

  function categoryName(id) {
    var target = Number(id)
    for (var i = 0; i < categories.length; i++) {
      if (Number(categories[i].id) === target) return categories[i].name
    }
    return ''
  }

  /**
   * @param {{keyword?:string, categoryId?:number, sort?:string, page?:number, size?:number}} options
   * @returns {Promise<{records:Array,total:number,page:number,size:number}>}
   */
  function queryProducts(options) {
    options = options || {}
    var params = []
    var keyword = String(options.keyword || '').trim()
    if (keyword) params.push('keyword=' + encodeURIComponent(keyword))
    if (Number(options.categoryId)) params.push('categoryId=' + Number(options.categoryId))
    if (options.sort && options.sort !== 'default') params.push('sort=' + encodeURIComponent(options.sort))
    params.push('page=' + (Math.max(1, Number(options.page)) || 1))
    params.push('size=' + (Number(options.size) || 12))

    return api.get('/products?' + params.join('&'))
  }

  function getProduct(id) {
    return api.get('/products/' + encodeURIComponent(id))
  }

  global.ShopData = {
    categories: categories,
    escapeHtml: escapeHtml,
    loadCategories: loadCategories,
    categoryName: categoryName,
    queryProducts: queryProducts,
    getProduct: getProduct
  }
})(window)
