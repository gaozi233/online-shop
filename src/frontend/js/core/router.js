/**
 * hash 路由：#/  #/products/1  #/?keyword=xx&page=2
 * 只用 hash，所以 file:// 双击打开、静态服务器、Nginx 托管都能用，不需要服务端 rewrite。
 */
;(function (global) {
  'use strict'

  var routes = []
  var notFoundHandler = null
  var lastPath = null

  function splitPath(path) {
    return path.split('/').filter(function (s) {
      return s !== ''
    })
  }

  function matchRoute(segments, parts) {
    if (segments.length !== parts.length) return null
    var params = {}
    for (var i = 0; i < segments.length; i++) {
      var seg = segments[i]
      if (seg.charAt(0) === ':') {
        params[seg.slice(1)] = decodeURIComponent(parts[i])
      } else if (seg !== parts[i]) {
        return null
      }
    }
    return params
  }

  function parseQuery(search) {
    var query = {}
    if (!search) return query
    search.split('&').forEach(function (pair) {
      if (!pair) return
      var index = pair.indexOf('=')
      var key = index < 0 ? pair : pair.slice(0, index)
      var value = index < 0 ? '' : decodeURIComponent(pair.slice(index + 1).replace(/\+/g, ' '))
      query[decodeURIComponent(key)] = value
    })
    return query
  }

  function parseHash() {
    var raw = global.location.hash.replace(/^#/, '')
    if (!raw) raw = '/'
    var qIndex = raw.indexOf('?')
    var path = qIndex >= 0 ? raw.slice(0, qIndex) : raw
    var search = qIndex >= 0 ? raw.slice(qIndex + 1) : ''
    if (path.charAt(0) !== '/') path = '/' + path
    if (path.length > 1 && path.charAt(path.length - 1) === '/') path = path.slice(0, -1)
    return { path: path, query: parseQuery(search) }
  }

  function currentHash() {
    return global.location.hash.replace(/^#/, '') || '/'
  }

  function render() {
    var loc = parseHash()
    var parts = splitPath(loc.path)
    var found = null

    for (var i = 0; i < routes.length; i++) {
      var params = matchRoute(routes[i].segments, parts)
      if (params) {
        found = { handler: routes[i].handler, params: params }
        break
      }
    }

    var container = document.getElementById('app')
    if (!container) return

    container.innerHTML = ''
    var ctx = { path: loc.path, query: loc.query, params: found ? found.params : {} }

    if (found) {
      found.handler(container, ctx)
    } else if (notFoundHandler) {
      notFoundHandler(container, ctx)
    }

    // 只有换页面才回到顶部，改筛选条件时不跳
    if (lastPath !== loc.path) {
      global.scrollTo(0, 0)
      lastPath = loc.path
    }
  }

  function go(path) {
    if (currentHash() === path) render()
    else global.location.hash = path
  }

  function replace(path) {
    if (currentHash() === path) {
      render()
      return
    }
    if (global.history && typeof global.history.replaceState === 'function') {
      global.history.replaceState(null, '', '#' + path)
      render()
    } else {
      global.location.hash = path
    }
  }

  global.ShopRouter = {
    on: function (pattern, handler) {
      routes.push({ segments: splitPath(pattern), handler: handler })
    },
    go: go,
    replace: replace,
    current: function () {
      return parseHash()
    },
    start: function (options) {
      if (options && options.notFound) notFoundHandler = options.notFound
      global.addEventListener('hashchange', render)
      render()
    }
  }
})(window)
