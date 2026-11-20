/**
 * 顶栏交互：搜索、用户区、登录弹窗、购物车角标、轻提示
 */
;(function (global) {
  'use strict'

  var doc = document
  var Store = global.ShopStore
  var esc = global.ShopData.escapeHtml

  /* ---------------- 轻提示 ---------------- */
  var toastWrap = doc.getElementById('toastWrap')

  function toast(message, type) {
    var el = doc.createElement('div')
    el.className = 'toast' + (type ? ' ' + type : '')
    el.textContent = message
    toastWrap.appendChild(el)
    while (toastWrap.children.length > 3) {
      toastWrap.removeChild(toastWrap.firstElementChild)
    }
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el)
    }, 2400)
  }

  /* ---------------- 购物车角标 ---------------- */
  var badge = doc.getElementById('cartBadge')

  function renderBadge() {
    var count = Store.cart.count()
    badge.textContent = count > 99 ? '99+' : String(count)
    badge.hidden = count === 0
  }

  /* ---------------- 用户区 ---------------- */
  var authArea = doc.getElementById('authArea')

  function renderAuth() {
    var user = Store.user.current()
    if (!user) {
      authArea.innerHTML =
        '<button class="btn ghost" type="button" data-auth="login">登录</button>' +
        '<button class="btn primary" type="button" data-auth="register">注册</button>'
      return
    }
    var initial = String(user.nickname || '用').slice(0, 1)
    authArea.innerHTML =
      '<button class="user-chip" type="button" id="userChip" aria-haspopup="true" aria-expanded="false">' +
      '<span class="avatar">' + esc(initial) + '</span>' +
      '<span class="user-name">' + esc(user.nickname) + '</span>' +
      '<svg class="caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>' +
      '</button>' +
      '<div class="user-menu" id="userMenu" hidden>' +
      '<button type="button" data-user="profile">个人中心</button>' +
      '<button type="button" data-user="orders">我的订单</button>' +
      '<hr />' +
      '<button type="button" data-user="logout">退出登录</button>' +
      '</div>'
  }

  function closeMenu() {
    var menu = doc.getElementById('userMenu')
    var chip = doc.getElementById('userChip')
    if (menu) menu.hidden = true
    if (chip) chip.setAttribute('aria-expanded', 'false')
  }

  function toggleMenu() {
    var menu = doc.getElementById('userMenu')
    var chip = doc.getElementById('userChip')
    if (!menu) return
    menu.hidden = !menu.hidden
    if (chip) chip.setAttribute('aria-expanded', String(!menu.hidden))
  }

  authArea.addEventListener('click', function (event) {
    var authBtn = event.target.closest('[data-auth]')
    if (authBtn) {
      openAuth(authBtn.getAttribute('data-auth'))
      return
    }
    if (event.target.closest('#userChip')) {
      toggleMenu()
      return
    }
    var item = event.target.closest('[data-user]')
    if (item) {
      closeMenu()
      var command = item.getAttribute('data-user')
      if (command === 'logout') {
        Store.user.logout()
        toast('已退出登录', 'success')
      } else if (command === 'orders') {
        toast('我的订单页面开发中，下一步实现', 'info')
      } else {
        toast('个人中心页面开发中，下一步实现', 'info')
      }
    }
  })

  doc.addEventListener('click', function (event) {
    if (!event.target.closest('.auth-area')) closeMenu()
  })

  doc.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') closeMenu()
  })

  /* ---------------- 登录 / 注册弹窗 ---------------- */
  var dialog = doc.getElementById('authDialog')
  var form = doc.getElementById('authForm')
  var el = {
    title: doc.getElementById('authTitle'),
    hint: doc.getElementById('authHint'),
    nicknameField: doc.getElementById('nicknameField'),
    nickname: doc.getElementById('authNickname'),
    username: doc.getElementById('authUsername'),
    password: doc.getElementById('authPassword'),
    submit: doc.getElementById('authSubmit'),
    switchLink: doc.getElementById('authSwitch'),
    close: doc.getElementById('authClose')
  }

  var mode = 'login'

  function syncMode() {
    var isRegister = mode === 'register'
    el.title.textContent = isRegister ? '注册新账号' : '登录云市商城'
    el.hint.innerHTML = isRegister
      ? '注册为演示功能，提交后直接进入登录态'
      : '演示账号 <code>guest</code> / <code>Guest@123456</code>'
    el.nicknameField.hidden = !isRegister
    el.submit.textContent = isRegister ? '注册并登录' : '登 录'
    el.switchLink.innerHTML = isRegister
      ? '已有账号？<button type="button" data-switch="login">直接登录</button>'
      : '还没有账号？<button type="button" data-switch="register">立即注册</button>'
    el.password.value = ''
  }

  function openAuth(nextMode) {
    mode = nextMode === 'register' ? 'register' : 'login'
    syncMode()
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal()
    } else {
      dialog.setAttribute('open', '')
    }
    el.username.focus()
  }

  function closeAuth() {
    if (typeof dialog.close === 'function' && dialog.open) dialog.close()
    else dialog.removeAttribute('open')
  }

  el.close.addEventListener('click', closeAuth)

  el.switchLink.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-switch]')
    if (!btn) return
    mode = btn.getAttribute('data-switch')
    syncMode()
  })

  form.addEventListener('submit', function (event) {
    event.preventDefault()
    var username = el.username.value.trim()
    var password = el.password.value

    if (!username) return toast('请输入用户名', 'warn')
    if (!password) return toast('请输入密码', 'warn')

    if (mode === 'register') {
      if (password.length < 6) return toast('密码至少 6 位', 'warn')
      Store.user.register({ username: username, nickname: el.nickname.value })
      toast('注册成功，已自动登录（演示）', 'success')
      closeAuth()
      return
    }

    try {
      var user = Store.user.login(username, password)
      toast('欢迎回来，' + user.nickname, 'success')
      closeAuth()
    } catch (error) {
      toast(error.message, 'warn')
    }
  })

  /* ---------------- 搜索 ---------------- */
  var searchForm = doc.getElementById('searchForm')
  var searchInput = doc.getElementById('searchInput')

  searchForm.addEventListener('submit', function (event) {
    event.preventDefault()
    var keyword = searchInput.value.trim()
    searchInput.blur()
    if (global.ShopHome) global.ShopHome.applyFilters({ keyword: keyword })
  })

  /* ---------------- 顶栏阴影 ---------------- */
  var header = doc.getElementById('siteHeader')

  function onScroll() {
    header.classList.toggle('is-scrolled', global.scrollY > 8)
  }

  global.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  /* ---------------- 其它未完成入口 ---------------- */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-todo]'), function (node) {
    node.addEventListener('click', function () {
      toast(node.getAttribute('data-todo') + '页面开发中，下一步实现', 'info')
    })
  })

  /* ---------------- 初始化 ---------------- */
  renderAuth()
  renderBadge()

  Store.onChange(function () {
    renderAuth()
    renderBadge()
  })

  global.ShopUI = { toast: toast }
})(window)
