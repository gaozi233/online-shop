# 云市商城 · 在线购物网站

网络应用架构设计与开发 课程实验。**前端是纯静态站**：只用 HTML、CSS、原生 JavaScript，没有框架、没有构建工具、没有依赖；后端在 `src/backend`（Spring Boot + MyBatis + SQL Server），当前前端仍走本地数据，尚未接接口。

## 一键启动（本地脚本，不入库）

> 这两个 bat 和 `scripts/` 下的 ps1 含有本机路径与本地环境判断，已在 `.gitignore` 里排除，只留在本地。

双击 **`main/一键启动.bat`**，它会依次完成：

1. 请求管理员权限（启动、配置 SQL Server 需要）
2. 启动 SQL Server 服务；TCP/IP 或混合认证没开时自动打开并重启服务
3. 建库 `shop`、建 SQL 账号 `shop`、建 6 张表、灌种子数据（重复执行安全）
4. 源码有更新时自动用便携 Maven 打包（`D:\AIProject\008\.tools`）
5. 启动后端，等 `/api/health` 通过后自动打开 <http://localhost:8080>

停止服务：双击 **`main/一键停止.bat`**（只停后端，SQL Server 保持运行）。

命令行等价写法：

```bash
powershell -ExecutionPolicy Bypass -File main\scripts\start.ps1
```

运行日志在 `main/.run/app.log`，后端异常在 `main/.run/app.err`。

## 打开

通过后端访问：**<http://localhost:8080>**（一键启动会自动打开）。

前端已经接入接口，所以不能再双击 `index.html` 用 `file://` 打开——那样跨域拿不到数据和会话。

页面用 **hash 路由**（`#/products/1`），刷新、前进后退、直接粘贴带参数的地址都正常。

## 路由

| 地址 | 页面 |
| --- | --- |
| `#/` | 首页（商品列表） |
| `#/?keyword=键盘&categoryId=2&page=2` | 首页 + 筛选条件（可分享、可刷新） |
| `#/products/1` | 商品详情 |
| `#/cart` | 购物车（需登录） |
| `#/checkout` | 结算填单（需登录） |
| `#/orders`、`#/orders?status=10` | 我的订单（按状态筛选） |
| `#/orders/{orderNo}` | 订单详情（状态时间轴、支付/取消/确认收货） |
| 其它 | 404 页 |

## 目录

```
main/
├── src/                         代码，按「端」分层
│   ├── README.md                分层约定
│   ├── frontend/                前端
│   │   ├── index.html           壳页面：顶栏 + 页面容器 + 登录弹窗
│   │   ├── css/
│   │   │   ├── style.css        基础样式、顶栏、商品卡片、弹窗
│   │   │   └── pages.css        购物车 / 结算 / 订单
│   │   ├── js/
│   │   │   ├── core/            storage · data · store · router
│   │   │   ├── ui/              toast · header
│   │   │   ├── pages/           home · product · cart · checkout · orders
│   │   │   └── app.js           注册路由并启动
│   │   └── assets/images/       商品图片（当前用 emoji + 渐变占位）
│   └── backend/                 Spring Boot 后端（30 个接口，见其 README）
├── docs/                        设计文档（不纳入 git）
├── tools/                       文档拆分脚本
└── README.md
```

没有打包、没有模块系统：脚本按顺序用 `<script>` 引入，共用一个 `window` 命名空间（`ShopStorage` / `ShopData` / `ShopStore` / `ShopRouter` / `ShopToast` / `ShopHeader` / `ShopHome` / `ShopProduct` / `ShopCart` / `ShopCheckout` / `ShopOrders` / `ShopOrderDetail`）。

## 数据与接口

前端所有数据都来自后端接口，`js/core/api.js` 统一封装（`credentials: same-origin`、解包 `{code,message,data}`、`code != 0` 抛错）。

| 模块 | 接口 |
| --- | --- |
| 商品 | `GET /api/products`、`GET /api/products/{id}`、`GET /api/categories` |
| 登录 | `POST /api/auth/login`、`POST /api/auth/register`、`POST /api/auth/logout`、`GET /api/user/me` |
| 购物车 | `GET /api/cart`、`POST /api/cart/items`、`PUT/DELETE /api/cart/items/{productId}`、`DELETE /api/cart` |
| 订单 | `POST /api/orders`、`GET /api/orders`、`GET /api/orders/{orderNo}`、`POST .../pay|cancel|finish` |

本地只缓存一份登录用户信息（`localStorage` 键 `yunshi:user`）用于首屏渲染，真实状态以服务端会话为准。

> 后端跑在 `localhost:8080`，所以页面必须通过 <http://localhost:8080> 打开；`file://` 会因为跨域拿不到 Cookie。

## 演示账号

| 账号 | 密码 |
| --- | --- |
| `guest` | `Guest@123456` |
| `admin` | `Admin@123456` |

## 已完成（前端）

- hash 路由 + 404 页；刷新、前进后退、直接粘贴带参数的地址都正常
- 顶栏：品牌标识 / 搜索 / 我的订单 / 购物车角标 / 登录注册 / 登录后头像菜单
- 首页：搜索、分类、排序、分页、骨架屏、两种空状态
- 商品详情：面包屑、价格、库存与销量、数量加减、加入购物车、缺货态
- 购物车：改数量（受库存限制）、删除、清空、合计、去结算
- 结算：收货信息校验（手机号正则）、商品清单、提交生成订单
- 我的订单：状态筛选、支付 / 取消 / 确认收货、订单详情（时间轴 + 明细 + 收货信息）
- 登录守卫：购物车 / 结算 / 订单未登录时提示登录
- 全部数据来自接口：商品、分类、登录态、购物车、订单都走后端，本地不再有模拟数据
- 管理端：商品目录（列表 / 新增 / 编辑 / 上下架 / 删除）、订单管理（状态与日期筛选、发货、详情弹窗）、销售统计（汇总卡片 + 日销售额柱状图 + 热销 Top 10）

## 待开发

部署上线（阿里云）、实验报告。
