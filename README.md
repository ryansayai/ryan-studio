# Ryan Studio｜全平台本地自媒体创作工作台（开源版）

> **Local-First AI Creator OS** — 选题库 · 口播稿多版本管理 · 拖拽制作看板 · 发布排期日历 · 4 大平台数据汇总与跨平台对比 · 内置 AI 助手  
> **出品 / Author**：Ryan（全平台同名：**Ryan的硅基补全计划** — 抖音 / 微信公众号 / 视频号 / 小红书 / B站）  
> **配套全系列 AI 实战资料库**：👉 [**ryansayai/ryan-ai-toolkit**](https://github.com/ryansayai/ryan-ai-toolkit) · **原创 Skill 仓库**：👉 [**ryansayai/ryan-skills**](https://github.com/ryansayai/ryan-skills)

**Ryan Studio** 是一套**完全运行在你自己电脑上、零月费、零 Node 运行时依赖、自带高颜值深浅双主题**的自媒体创作者全能工作台。  
它诞生于一次真实的 AI 编程实践——**没有手写一行底层业务代码，只用 6 轮自然语言对话让 Codex 从零架构并迭代而成**。现已彻底脱敏并通用化配置，**MIT 协议永久开源**，下载即可 30 秒跑起来。

---

## 为什么做 Ryan Studio？

做多平台自媒体最痛苦的 4 件事：
1. **每天打开一堆表格，却不知道今天第一件事该干啥**；
2. **抖音 / 视频号 / 小红书 / B 站数据全散在各自后台**，复盘一条爆款要切 4 个网页、拼 4 张表；
3. **写稿怕改乱、找旧稿翻半天**，给 AI 改稿又怕把原始知识库覆盖毁掉；
4. **云端 SaaS 又贵又卡**，而且未发布的商业选题和底稿根本不想存别人服务器。

**Ryan Studio 把这 4 件事一次性收口到一个本地工作台里。**

---

## 核心功能一览（12 个完整页面）

| 模块 | 页面 / 能力 | 解决什么痛点 |
| :--- | :--- | :--- |
| **工作空间** | **今日工作台** | 顶部棱镜聚焦卡直给今日 P0 任务 + 迷你待办进度条 + 近期作品核心曲线 |
| | **选题库 & 稿件副本** | 按内容线/阶段/有稿状态筛选；内建正文编辑器，**每次修改自动保留近 8 份历史版本** |
| | **制作看板** | 写稿中 → 待录制 → 剪辑中 → 待审核 → 待发布 → 待核实，**鼠标拖拽丝滑推进** |
| | **发布排期** | 月视图日历，一眼看清计划截止日与已发布作品，点选日期即可排期 |
| **分析与研究** | **作品库（明细 + 跨平台对比）** | 支持按播放、涨粉、收藏、**千播涨粉**排序；一键切换「跨平台对比」，横看同选题四平台表现 |
| | **数据分析** | 4 张 KPI 卡片 + 微缩趋势图 + 交互式 SVG 曲线 + 分组中位数表 + **自动揪出千播涨粉最高样本** |
| | **创作实验室** | 像做科学实验一样记录 A/B 测试（例如「前 5 秒亮成品 vs 痛点铺垫」对比） |
| **创作工具** | **AI 助手（本地沙箱 + 外部通用）** | 内置 5 大创作模板（选题研究/口播稿/素材准备/平台文案/数据复盘），支持直连本机 `Codex CLI` 只读沙箱，也可**一键复制完整上下文发给 Claude / ChatGPT / Gemini** |
| | **对标与素材** | 沉淀爆款结构、素材路径、可复用提示词 |
| | **数据接入中心** | 支持拖入 CSV/XLSX 预览导入、**文件夹每 30 秒自动热扫入库**、以及 **ChatCut 桌面看板一键校对同步** |
| **系统与安全** | **全局搜索 & 本地备份** | `Ctrl + K` 秒搜全库；SQLite 保留近 25 个版本快照；**每日首次启动及每次批量写入前自动 JSON 备份**；支持导出完整 Excel / JSON 恢复 |

---

## 30 秒快速开始（零基础小白友好）

> **运行前提**：仅需安装 **Python 3.10+**（不需要安装 Node.js，仓库已附带预编译前端）。

### Windows 用户（推荐）
1. 点击本页右上角 **Code → Download ZIP** 解压（或 `git clone` 本仓库）。
2. 双击根目录下的 **`启动工作台.bat`**。
   - 首次运行会自动安装 `fastapi`、`uvicorn`、`openpyxl` 三个轻量依赖；
   - 自动启动本地服务并在浏览器打开 **`http://127.0.0.1:18736`**。
3. 首次打开会加载内置的**高颜值演示数据**，你可以先随便点点体验全部功能；熟悉后点顶部提示条的 **「清空演示数据」** 或进入左下角 **「工作台设置」** 自定义你的名字、频道标语和内容线，即可正式投入使用！

### macOS / Linux 用户
```bash
git clone https://github.com/ryansayai/ryan-studio.git
cd ryan-studio
chmod +x start.sh
./start.sh
```

### 自定义端口或数据目录（进阶）
```bash
# Windows PowerShell 示例
$env:RYAN_PORT="18788"
$env:RYAN_DATA="D:\MyCreatorData"
python studio.py
```

---

## 数据导入与多平台同步指南

### 方式 A：拖入表格 / 文件夹自动热扫（全平台通用）
1. 进入左侧 **「数据接入」**，可先下载标准 **Excel 模板**。
2. 从抖音 / 视频号 / 小红书 / B 站创作者后台导出作品明细（CSV 或 XLSX，支持 UTF-8 / GB18030，兼容常见中英文表头，只需包含**标题、发布时间、播放量**三列即可识别）。
3. 直接拖进页面先预览变更再确认写入，或直接把浏览器下载位置选到 **`导入报表/抖音`** 等对应平台子目录——后台服务每 **30 秒自动扫描入库**，且保证**旧日期绝不覆盖新记录**。

### 方式 B：联动 ChatCut 桌面端按需校对同步
- 如果你使用 **ChatCut 桌面端**连接了抖音、小红书、视频号、B 站账号，可把本仓库里的 [`docs/COLLABORATION.md`](./docs/COLLABORATION.md) 交给 Codex，直接说一句 **「同步 ChatCut」**，即可自动读取看板单帖数据并按防呆规则安全入库。
- 同步不存储账号密码，强制过滤原帖网址与令牌，且零播放不会覆盖有效历史播放。

---

## 隐私与安全设计（Local-First）

- **纯本地监听**：仅绑定 `127.0.0.1`，不对外网开放，自带主机头与 CSRF 校验。
- **防误覆盖**：全站写入采用乐观锁 `rev`，导入/重置/恢复前自动在 `data/备份/` 生成时间戳快照。
- **AI 发送前完全透明**：内置 AI 助手默认不勾选稿件正文，发送前可展开「查看将要发送的内容」逐字核对；调用 Codex CLI 时强制启用 `--sandbox read-only --ephemeral`，绝不越权改文件。
- **Git 防泄密护栏**：`.gitignore` 已默认屏蔽 `data/`、`导入报表/`、`*.db`、`*.csv`、`*.xlsx`，避免你二次开发提交代码时误传私人数据。

---

## 把它改造成你的专属工作台（3 条万能二开提示词）

你可以直接把本仓库丢给 **Codex / Claude Code / Antigravity / Cursor**，用自然语言继续扩展功能：

1. **加新功能（先定方案防改乱）**
   > 请先阅读 `studio.py`、`reports.py` 和 `source/app.jsx`，不要破坏现有 SQLite 乐观锁、自动备份与脱敏结构。我想增加一个【例如：商单排期与收入统计页 / 标题 AB 评分工具】，请先给我最小改动方案和涉及文件清单，我确认后再改代码并用 `esbuild` 重新打包 `web/app.js`。
2. **对接你自己的本地笔记库（Obsidian / Notion 导出）**
   > 请写一个独立的一次性导入脚本 `scripts/import_obsidian.py`，只读扫描我本地目录 `【填你的目录】` 里的 Markdown 稿件，通过 `http://127.0.0.1:18736/api/edit` 写入 Ryan Studio 的选题副本，严禁修改原文件。
3. **接入你习惯的大模型 API（DeepSeek / Gemini / OpenAI 兼容接口）**
   > 请查看 `studio.py` 中的 `/api/ai` 接口，保留原 Codex CLI 选项的同时，增加一个从环境变量读取 `OPENAI_API_KEY` 和 `OPENAI_BASE_URL` 的后端分支（严禁硬编码 Key），并在设置页增加模型切换开关。

---

## 项目目录结构

```text
ryan-studio/
├── studio.py            # FastAPI 本地服务、SQLite 版本存储、30 秒文件夹热扫与 AI 沙箱入口
├── reports.py           # 多平台 CSV/XLSX 兼容解析、去重合并、Excel 导出引擎
├── chatcut_reports.py   # ChatCut 单帖快照解析、URL/Token 清洗与历史保护引擎
├── Ryan Studio.pyw      # Windows 无黑框桌面启动器
├── 启动工作台.bat        # Windows 一键装依赖并启动脚本
├── start.sh             # macOS / Linux 一键启动脚本
├── requirements.txt     # Python 轻量依赖（仅 3 个包）
├── source/
│   ├── app.jsx          # React 19 前端全部源码（可按需二开）
│   ├── demo.json        # 内置脱敏演示数据（首次启动自动加载，支持一键清空）
│   └── package.json     # 前端构建依赖（日常运行无需安装）
├── web/                 # 预编译静态产物（app.js / style.css / 字体与图标）
└── docs/
    └── COLLABORATION.md # 给 Codex / Claude Code / Antigravity 的本地协作协议
```

---

## 交流与更多开源工具

- **全平台同名**：**`Ryan的硅基补全计划`**（抖音 / 微信公众号 / 视频号 / 小红书 / B站）
- **微信交流 / 合作**：`ryansayai`（加好友备注 `GitHub` 或 `RyanStudio`）
- **全系列 AI 实战手册与提示词库**：👉 [ryansayai/ryan-ai-toolkit](https://github.com/ryansayai/ryan-ai-toolkit)
- **原创 Skill 仓库**：👉 [ryansayai/ryan-skills](https://github.com/ryansayai/ryan-skills)

## License

Released under the [MIT License](./LICENSE).  
*Turn information into judgment — Ryan.*
