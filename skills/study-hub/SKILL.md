---
name: study-hub
description: 打开并操作「学习工作台」一体化侧栏面板（v5 · 五栏：今日/校园/文件/工作流/维护）：聚合今日课表与 Canvas DDL、48+ 同济校园与自定义书签、1系统/Canvas/图书馆/座位/一卡通只读查询、Canvas 课程增量同步至 10 课程目录、Documents 文件管家、00 收件箱整理、隐私过滤打包上传 NotebookLM / AI Studio 及本地 Git 快照。
---

# 学习工作台（study-hub · v5）

当用户需要查看今日课表与近期 Canvas 作业 DDL、访问同济校园常用网站、查询教务/图书馆/座位/一卡通、管理 `~/Documents` 文件、整理 `00 收件箱 Inbox/`、打包资料投喂 NotebookLM / Google AI Studio 或创建本地 Git 快照时：

1. 调用 `study-hub_hub` MCP 服务器的 `open_study_hub` 工具打开侧栏面板（`tab` 可选 `today`、`campus`、`files`、`workflows`、`maintenance`，`unitPath` 可选如 `10 课程 Courses/高等数学`）。
2. 如用户仅在对话中直接询问某项校内实时信息（如“查一下今天课表”、“搜一下图书馆的线性代数”、“看下近期 Canvas DDL”），可直接调用 `study-hub_hub` 的 `query_tongji_campus` 工具返回结果；若提示未登录，引导用户在面板点击「扫码登录」完成统一认证微信扫码。
3. 打包上传云端前必须遵守隐私双保险：自动剔除 `_private/` 与 `[LOCAL]` 文件（本地登录态与独立浏览器 Profile 隔离存放在 `~/.gemini/antigravity/plugin_data/study-hub/`，绝不混入工作区或上传云端），并先展示清单请用户确认。
4. 整理 `00 收件箱 Inbox/` 必须先只读扫描并展示《拟移动清单》，经用户勾选确认后再移动；Canvas 课程同步仅增量新增新课件与新作业说明，绝不覆盖已有本地文件。
