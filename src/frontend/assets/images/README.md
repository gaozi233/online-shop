# 图片资源

商品图片放这个目录，例如 `assets/images/kb87.jpg`。

目前 `<article class="card">` 的缩略图是「渐变底 + emoji」，用 `js/data.js` 里每件商品的 `hue` 与 `emoji` 生成，不依赖任何图片文件。

要换成真实图片，两处小改动：

1. `js/data.js` 的商品加一个字段：

   ```js
   { id: 1, ..., emoji: '⌨️', hue: 218, image: 'assets/images/kb87.jpg' }
   ```

2. `js/home.js` 的 `cardHtml()` 里，缩略图内容按有没有 `image` 二选一：

   ```js
   var visual = product.image
     ? '<img class="thumb-img" src="' + esc(product.image) + '" alt="" loading="lazy">'
     : '<span class="emoji" aria-hidden="true">' + esc(product.emoji) + '</span>'
   ```

3. `css/style.css` 加一条：

   ```css
   .thumb-img { width: 100%; height: 100%; object-fit: cover; }
   ```
