# 云市商城 · 在线购物网站

网络应用架构设计与开发 课程实验。**纯前端静态站**：只用 HTML、CSS、原生 JavaScript，没有框架、没有构建工具、没有依赖。

## 打开

直接双击 `src/frontend/index.html` 就能看，不需要装 Node、不需要 `npm install`、不需要起服务器。

想让筛选条件同步到地址栏（`?keyword=` 这类参数）时，用任意静态服务器从 `main/` 或 `src/frontend/` 起：

```bash
cd src/frontend
python -m http.server 8080      # 然后访问 http://localhost:8080
```

> `file://` 打开时浏览器不允许改地址栏，所以筛选条件不会写进 URL，其它功能都正常。

## 目录

```
main/
├── src/                      代码，按「端」分层
│   ├── README.md             分层约定
│   └── frontend/             前端（本次实验的全部代码）
│       ├── index.html        页面结构：顶栏 / 列表 / 登录弹窗
│       ├── css/style.css     全部样式
│       ├── js/
│       │   ├── data.js       商品与分类数据、筛选排序分页
│       │   ├── store.js      登录态与购物车（内存）
│       │   ├── ui.js         顶栏交互：搜索、用户菜单、登录弹窗、角标、轻提示
│       │   └── home.js       首页渲染：分类、排序、分页、商品网格
│       └── assets/images/    商品图片（当前用 emoji + 渐变占位）
├── docs/                     设计文档（与代码分开）
├── tools/                    文档拆分脚本
└── README.md
```

没有打包、没有模块系统：四个脚本按顺序用 `<script>` 引入，共用一个 `window` 上的命名空间（`ShopData` / `ShopStore` / `ShopUI` / `ShopHome`），因此双击打开也不会遇到模块跨域限制。

## 加商品

编辑 [`src/frontend/js/data.js`](src/frontend/js/data.js) 里的 `products` 数组，一条就是一件商品：

```js
{
  id: 1,
  categoryId: 1,        // 对应 categories 里的 id
  name: '商品名',
  subtitle: '一句卖点',
  price: 99,
  stock: 10,            // 0 显示缺货，≤5 显示「仅剩 N 件」
  sales: 0,             // 销量排序与「热卖」角标
  emoji: '📦',          // 缩略图占位图标
  hue: 210              // 缩略图渐变色相 0–360
}
```

现在 `products` 是空的，首页显示「商品正在上架中」。

## 演示账号

| 账号 | 密码 |
| --- | --- |
| `guest` | `Guest@123456` |
| `admin` | `Admin@123456` |

账号写在 [`src/frontend/js/store.js`](src/frontend/js/store.js) 的 `ACCOUNTS` 里，登录只是前端校验。

## 已完成

- 顶栏：品牌标识 / 搜索 / 我的订单 / 购物车角标 / 登录注册 / 登录后头像菜单
- 搜索与筛选：关键词、分类、排序（综合 / 价格升降 / 销量），全部在本地计算
- 列表：骨架屏、空状态（无商品 / 无搜索结果两种）、分页
- 购物车：加购后角标即时更新
- 响应式：宽屏多列 → 900 三列 → ≤640 两列

## 待开发

商品详情页、购物车页、结算与订单页、独立的登录注册页、管理端。
