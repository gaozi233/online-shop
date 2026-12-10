/**
 * 后端接口封装
 * - 同源部署（后端托管前端），所以 base 用空前缀
 * - 会话用 Cookie，credentials 必须是 same-origin
 * - 统一解包 { code, message, data }，code != 0 抛 Error(message)
 */
;(function (global) {
  'use strict'

  var PREFIX = '/api'

  function request(path, options) {
    options = options || {}
    var init = {
      method: options.method || 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' }
    }
    if (options.body !== undefined) {
      init.headers['Content-Type'] = 'application/json; charset=utf-8'
      init.body = JSON.stringify(options.body)
    }

    return fetch(PREFIX + path, init).then(function (response) {
      return response.text().then(function (text) {
        var body = null
        try {
          body = text ? JSON.parse(text) : null
        } catch (error) {
          body = null
        }

        if (!response.ok) {
          throw new Error((body && body.message) || '请求失败（HTTP ' + response.status + '）')
        }
        if (!body) {
          throw new Error('返回内容不是 JSON，可能后端没启动')
        }
        if (body.code !== 0) {
          var error = new Error(body.message || '请求失败')
          error.code = body.code
          throw error
        }
        return body.data
      })
    })
  }

  global.ShopApi = {
    get: function (path) {
      return request(path)
    },
    post: function (path, body) {
      return request(path, { method: 'POST', body: body === undefined ? {} : body })
    },
    put: function (path, body) {
      return request(path, { method: 'PUT', body: body === undefined ? {} : body })
    },
    del: function (path) {
      return request(path, { method: 'DELETE' })
    }
  }
})(window)
