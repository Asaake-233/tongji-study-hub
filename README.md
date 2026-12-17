# 学习工作台（Antigravity 插件）

同济校园日常的一体化侧栏面板，运行在 Google Antigravity 中。

DSH 版面板插件见 [tongji-campus-assistant](https://github.com/Asaake-233/tongji-campus-assistant)，两者相互独立。

## 功能

| 页面 | 内容 |
|---|---|
| 今日 | 可自定义增删与拖拽排序的顶部指标/网址卡片、今日课表、Canvas 近期作业与活跃课程目录 |
| 校园 | 7 大可自定义分类的 Chrome 风格圆形图标卡片（本地缓存站点图标、支持拖拽与按钮排序、置顶去重），并将 Canvas 课程列表 / 1系统课表与公告 / 图书馆 / 空间座位 / 一卡通实时查询整合至对应卡片 |
| 文件 | Documents 目录实时搜索与四层目录（资料、工作区、成品、构建）、NotebookLM 打包、Git 快照 |
| 工作流 | 4 套学习工作流与支持可视化增删改的 AI Studio 角色模板、NotebookLM 提示词与快捷入口 |
| 维护 | 收件箱归类、统一认证登录态管理、构建缓存清理 |

界面使用同济大学官方矢量校徽，深浅色自动跟随宿主。登录在本机独立 Chrome 中扫码完成，Cookie 只保存在 `~/.gemini/antigravity/plugin_data/study-hub/`，不进入仓库。

## 安装

要求：macOS、Antigravity、Python 3、Node 22 及以上、本机 Google Chrome。扫码登录和「Finder 打开」用到了 macOS 的 `osascript` / `open`，Linux 与 Windows 未测试。

```bash
git clone https://github.com/Asaake-233/tongji-study-hub.git ~/.gemini/config/plugins/study-hub

# 登录与查询引擎依赖
cd ~/.gemini/config/plugins/study-hub/bin/tongji-engine && npm install --omit=dev
```

装完重启 Antigravity，在对话里说「打开学习工作台」即可。第一次点右上角「统一认证」会弹出独立 Chrome 窗口，用微信扫码登录。

## 文件页的目录约定

「文件」「维护」两页管理 Documents 下一套固定的目录，缺哪个都不会报错，只是对应列表为空：

```
Documents/
├── 00 收件箱 Inbox/          待整理文件，维护页扫描后按关键词归位
├── 10 课程 Courses/<课程>/   课程资料与作业目录
├── 20 书库与自学 Library/
├── 30 竞赛 Competitions/
├── 40 科研 Research/
└── 50 校园与个人 Campus/
```

每个课程、竞赛目录内部是 `01 资料 Sources`、`02 工作区 Workspace`、`03 成品 Deliverables` 三层（在面板里「新建」会自动建好）。含 `_private` 的目录和文件名带 `[LOCAL]` 的文件，打包上传 NotebookLM 时一律排除。

## 可替换的配置

都是环境变量，不设就用默认值：

| 变量 | 默认值 | 作用 |
|---|---|---|
| `STUDY_HUB_DOCS_ROOT` | `~/Documents` | 文件页与维护页管理的根目录 |
| `STUDY_HUB_WORKFLOWS_DIR` | `<Documents>/70 AI配置 Config/workflows`（存在时），否则插件内置的 `workflows/` | AI Studio 提示词、收件箱与快照脚本的位置 |
| `STUDY_HUB_NODE` | `PATH` 里的 `node` | 指定 Node 可执行文件 |
| `TONGJI_ONLINE_CHROME` | 系统默认 Chrome 路径 | 指定 Chrome 可执行文件 |

`mcp_config.json` 里的 Python 命令是 `python3`，如果你的环境里 `python3` 不在 `PATH`，改成绝对路径即可。

提示词模板放在 `workflows/ai_studio_prompts/`，每个 `.md` 一个模板，面板会自动列出，想加自己的直接新增文件。

## 修改界面

源码在 `ui-src/`（`app.ts` 逻辑与模板，`build.mjs` 样式与打包），产物是 `ui/app.html`：

```bash
cd ui-src && npm install && npm run build
```

## 目录

```
plugin.json          插件清单
workflows/           内置的提示词模板与收件箱、Git 快照脚本
mcp_config.json      MCP 服务声明
bin/                 Python MCP 服务与 Node 查询引擎
ui-src/              前端源码
ui/app.html          构建产物
assets/              校徽与校园网址清单
skills/              插件自带技能（study-hub）
```
