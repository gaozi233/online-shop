/**
 * localStorage 封装：所有键统一前缀，出错（隐私模式 / 禁用存储）时静默降级为内存态
 */
;(function (global) {
  'use strict'

  var NS = 'yunshi:'

  function get(key, fallback) {
    try {
      var raw = global.localStorage.getItem(NS + key)
      if (raw === null) return fallback
      var value = JSON.parse(raw)
      return value === null ? fallback : value
    } catch (e) {
      return fallback
    }
  }

  function set(key, value) {
    try {
      global.localStorage.setItem(NS + key, JSON.stringify(value))
      return true
    } catch (e) {
      return false
    }
  }

  function remove(key) {
    try {
      global.localStorage.removeItem(NS + key)
    } catch (e) {
      /* 忽略 */
    }
  }

  global.ShopStorage = { get: get, set: set, remove: remove }
})(window)
