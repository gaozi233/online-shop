/**
 * 顶栏：搜索、用户区（登录/注册弹窗）、购物车角标、滚动阴影
 */
;(function (global) {
  'use strict'

  var doc = document
  var Store = global.ShopStore
  var Router = global.ShopRouter
  var Toast = global.ShopToast
  var esc = global.ShopData.escapeHtml

  var authArea = doc.getElementById('authArea')
  var badge = doc.getElementById('cartBadge')
  var header = doc.getElementById('siteHeader')
  var searchForm = doc.getElementById('searchForm')
  var searchInput = doc.getElementById('searchInput')

  /* ---------------- 购物车角标 ---------------- */
  function renderBadge() {
    var count = Store.cart.count()
    badge.textContent = count > 99 ? '99+' : String(count)
    badge.hidden = count === 0
  }

  /* ---------------- 用户区 ---------------- */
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
      (Number(user.role) === 1 ? '<button type="button" data-user="admin">管理后台</button>' : '') +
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
          .then(function () {
            Toast.show('已退出登录', 'success')
          })
          .catch(function (error) {
            Toast.show(error.message || '退出失败', 'warn')
          })
      } else if (command === 'admin') {
        Router.go('/admin/products')
      } else if (command === 'orders') {
        Router.go('/orders')
      } else {
        Toast.show('个人中心页面开发中，下一步实现', 'info')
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
    emailField: doc.getElementById('emailField'),
    email: doc.getElementById('authEmail'),
    username: doc.getElementById('authUsername'),
    password: doc.getElementById('authPassword'),
    submit: doc.getElementById('authSubmit'),
    switchLink: doc.getElementById('authSwitch'),
    close: doc.getElementById('authClose')
  }

  var mode = 'login'
  var submitting = false

  function syncMode() {
    var isRegister = mode === 'register'
    el.title.textContent = isRegister ? '注册新账号' : '登录云市商城'
    el.hint.innerHTML = isRegister
      ? '用户名 4–32 位，密码至少 6 位'
      : '演示账号 <code>guest</code> / <code>Guest@123456</code>'
    el.nicknameField.hidden = !isRegister
    el.emailField.hidden = !isRegister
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
    if (submitting) return

    var username = el.username.value.trim()
    var password = el.password.value

    if (!username) return Toast.show('请输入用户名', 'warn')
    if (!password) return Toast.show('请输入密码', 'warn')

    submitting = true
    el.submit.disabled = true

    var task
    if (mode === 'register') {
      var email = el.email.value.trim()
      if (username.length < 4) {
        resetSubmit()
        return Toast.show('用户名至少 4 位', 'warn')
      }
      if (password.length < 6) {
        resetSubmit()
        return Toast.show('密码至少 6 位', 'warn')
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        resetSubmit()
        return Toast.show('请输入正确的邮箱', 'warn')
      }
      task = Store.user.register({
        username: username,
        password: password,
        email: email,
        nickname: el.nickname.value
      })
    } else {
      task = Store.user.login(username, password)
    }

    task.then(function (user) {
      Toast.show((mode === 'register' ? '注册成功，' : '欢迎回来，') + user.nickname, 'success')
      closeAuth()
      resetSubmit()
      return Store.cart.load().catch(function () {})
    }).catch(function (error) {
      Toast.show(error.message || '登录失败', 'warn')
      resetSubmit()
    })
  })

  function resetSubmit() {
    submitting = false
    el.submit.disabled = false
  }

  /* ---------------- 搜索 ---------------- */
  searchForm.addEventListener('submit', function (event) {
    event.preventDefault()
    var keyword = searchInput.value.trim()
    searchInput.blur()
    Router.go(keyword ? '/?keyword=' + encodeURIComponent(keyword) : '/')
  })

  // 地址栏变化时把关键词回填到搜索框
  function syncKeyword() {
    var keyword = Router.current().query.keyword || ''
    if (doc.activeElement !== searchInput && searchInput.value !== keyword) {
      searchInput.value = keyword
    }
  }

  global.addEventListener('hashchange', syncKeyword)

  /* ---------------- 顶栏阴影 ---------------- */
  function onScroll() {
    header.classList.toggle('is-scrolled', global.scrollY > 8)
  }

  global.addEventListener('scroll', onScroll, { passive: true })

  /* ---------------- 其它未完成入口 ---------------- */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-todo]'), function (node) {
    node.addEventListener('click', function () {
      Toast.show(node.getAttribute('data-todo') + '页面开发中，下一步实现', 'info')
    })
  })

  Array.prototype.forEach.call(doc.querySelectorAll('[data-link]'), function (node) {
    node.addEventListener('click', function () {
      Router.go(node.getAttribute('data-link'))
    })
  })

  /* ---------------- 初始化 ---------------- */
  renderAuth()
  renderBadge()
  syncKeyword()
  onScroll()

  Store.onChange(function () {
    renderAuth()
    renderBadge()
  })

  global.ShopHeader = { openAuth: openAuth }
})(window)
