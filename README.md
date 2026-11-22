# 云市商城 · 在线购物网站

网络应用架构设计与开发 课程实验。**纯前端静态站**：只用 HTML、CSS、原生 JavaScript，没有框架、没有构建工具、没有依赖。

## 打开

直接双击 `src/frontend/index.html` 就能看，不需要装 Node、不需要 `npm install`、不需要起服务器。

页面用 **hash 路由**（`#/products/1`），所以 `file://` 打开时地址栏、前进后退、刷新都正常。

部署到阿里云后用 Nginx 托管静态目录即可，不需要任何后端改写规则。

## 路由

| 地址 | 页面 |
| --- | --- |
| `#/` | 首页（商品列表） |
| `#/?keyword=键盘&categoryId=2&page=2` | 首页 + 筛选条件（可分享、可刷新） |
| `#/products/1` | 商品详情 |
| 其它 | 404 页 |

## 目录

```
main/
├── src/                         代码，按「端」分层
│   ├── README.md                分层约定
│   └── frontend/                前端（本次实验的全部代码）
│       ├── index.html           壳页面：顶栏 + 页面容器 + 登录弹窗
│       ├── css/style.css        全部样式
│       ├── js/
│       │   ├── core/            与界面无关的基础能力
│       │   │   ├── storage.js   localStorage 封装
│       │   │   ├── data.js      商品/分类数据 + 筛选排序分页
│       │   │   ├── store.js     登录态 + 购物车（自动持久化）
│       │   │   └── router.js    hash 路由
│       │   ├── ui/              可复用界面部件
│       │   │   ├── toast.js     轻提示
│       │   │   └── header.js    顶栏：搜索 / 用户菜单 / 登录弹窗 / 角标
│       │   ├── pages/           一个页面一个文件
│       │   │   ├── home.js      首页
│       │   │   └── product.js   商品详情
│       │   └── app.js           注册路由并启动
│       └── assets/images/       商品图片（当前用 emoji + 渐变占位）
├── docs/                        设计文档（不纳入 git）
├── tools/                       文档拆分脚本
└── README.md
```

没有打包、没有模块系统：脚本按顺序用 `<script>` 引入，共用一个 `window` 命名空间（`ShopStorage` / `ShopData` / `ShopStore` / `ShopRouter` / `ShopToast` / `ShopHeader` / `ShopHome` / `ShopProduct`）。

## 数据与本地存储

- 商品目录：编辑 [`src/frontend/js/core/data.js`](src/frontend/js/core/data.js) 的 `products` 数组，字段说明在文件头注释里。现在为空，首页显示「商品正在上架中」。
- 本地存储键：

  | 键 | 内容 |
  | --- | --- |
  | `yunshi:products` | 商品目录（管理员改动后写入） |
  | `yunshi:cart` | 购物车 |
  | `yunshi:user` | 登录态 |

  购物车和登录态刷新后保留；想清空就在浏览器控制台执行 `localStorage.clear()`。

## 演示账号

| 账号 | 密码 |
| --- | --- |
| `guest` | `Guest@123456` |
| `admin` | `Admin@123456` |

## 已完成

- hash 路由 + 404 页；刷新、前进后退、直接粘贴带参数的地址都正常
- 顶栏：品牌标识 / 搜索 / 我的订单 / 购物车角标 / 登录注册 / 登录后头像菜单
- 首页：搜索、分类、排序、分页、骨架屏、两种空状态
- 商品详情：面包屑、价格、库存与销量、数量加减、加入购物车、缺货态
- 本地存储：购物车、登录态刷新不丢

## 待开发

购物车页、结算与订单页、订单列表/详情、独立登录页、管理端（商品目录 / 订单 / 报表）。
