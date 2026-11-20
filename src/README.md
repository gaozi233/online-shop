# src · 代码

按「端」分层，一层一个文件夹：

| 目录 | 放什么 | 现状 |
| --- | --- | --- |
| [`frontend/`](frontend/) | 前端页面、样式、脚本、静态资源 | 已完成（纯 HTML / CSS / JS） |
| `backend/` | 后端服务 | 暂无，以后需要再建 |

约定：

- 新功能按归属放进对应的端，不在 `frontend/` 里写后端相关的东西。
- 每个端自己带入口：前端是 [`frontend/index.html`](frontend/index.html)。
- 文档在 [`../docs/`](../docs/)，与代码分开；文档生成脚本在 [`../tools/`](../tools/)。
