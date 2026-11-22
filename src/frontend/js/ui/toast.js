/**
 * 轻提示：底部居中，最多同时显示 3 条
 */
;(function (global) {
  'use strict'

  var wrap = null

  function container() {
    if (!wrap) wrap = document.getElementById('toastWrap')
    return wrap
  }

  function show(message, type) {
    var host = container()
    if (!host) return
    var el = document.createElement('div')
    el.className = 'toast' + (type ? ' ' + type : '')
    el.textContent = message
    host.appendChild(el)
    while (host.children.length > 3) {
      host.removeChild(host.firstElementChild)
    }
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el)
    }, 2400)
  }

  global.ShopToast = { show: show }
})(window)
