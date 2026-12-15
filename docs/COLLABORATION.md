# Ryan Studio · AI 本地协作说明

> 把这份文档发给 **Codex / Claude Code / Antigravity** 等支持本地操作或脚本调用的 AI 助手，即可让它按规范安全地读写你的创作工作台，或执行 ChatCut 看板按需同步。

## 安全底线

1. 仅在用户明确要求时读写工作台，默认地址为 `http://127.0.0.1:18736`（支持环境变量 `RYAN_PORT` 自定义）。
2. **禁止直接修改 SQLite 文件**（`data/studio.db`），必须走本地 HTTP 接口，以确保版本快照、自动备份和乐观锁生效。
3. **禁止向任何外部服务发送未经用户确认的稿件正文或私密数据**。排期、阶段变更或任务完成均不代表发布授权。
4. 不要把本机服务暴露到公网。

---

## 一、本地数据接口规范

### 1. 读取当前工作台状态
- `GET /api/state` → 返回 `{ rev, data, files, inbox, codex, updated }`
- `data.profile`：工作室名、创作者昵称、副标题、内容线数组 `lines`、ChatCut 账号名 `chatcutAccounts`、`demo` 标记。
- `data.topics` / `data.tasks` / `data.posts` / `data.notes` / `data.chats`：`id` 唯一的记录数组。
- 平台固定为：`抖音`、`视频号`、`小红书`、`B站`。
- 百分比使用 `0` 至 `1` 的小数（如 `0.385` 表示 `38.5%`），日期格式为 `YYYY-MM-DD`。

### 2. 原子写入更新（带乐观锁）
- `POST /api/edit`
- 请求头必须携带 `Content-Type: application/json` 与 `X-Ryan: 1`
- 提交时保留原记录的所有字段；若返回 `409 Conflict`，必须重新 `GET /api/state` 合并后再提交。

```python
import requests

s = requests.Session()
s.trust_env = False
base = 'http://127.0.0.1:18736/api/'

snap = s.get(base + 'state', timeout=8).json()
item = next(t for t in snap['data']['topics'] if t['id'] == 'T-101')
item['next'] = '核对三组实测数据与录屏镜头'

payload = {'rev': snap['rev'], 'ops': [{'part': 'topics', 'item': item}]}
r = s.post(base + 'edit', json=payload, headers={'X-Ryan': '1'}, timeout=8)
r.raise_for_status()
```

### 3. 选题制作阶段枚举
`选题`、`写稿中`、`待录制`、`剪辑中`、`待审核`、`待发布`、`待核实`、`已发布`、`暂放`、`归档`

---

## 二、当用户说「同步 ChatCut」时

> 仅按用户当次指令触发，不设定时任务，不保存任何平台登录密码。仅从用户已登录的 ChatCut 桌面端「数据看板 → 全部频道 → 按帖子」读取可见列；禁止采集原帖网址、Token 或执行发布/付费操作。

1. 确认 Ryan Studio 正在运行，并查看 ChatCut 桌面端窗口。在「数据看板」切换至 **全部频道 → 全部日期 → 按帖子**，向下滚动到底部直到「已显示 X / 共 Y 条」完全一致。
2. 仅提取更新时间、登录过期警告、默认表头列、单帖行标题、纯数字/百分比/横线与结尾计数。若检测到 `http://`、`https://` 或 `xsec_token` 必须拦截清除。
   - 在 Windows 中文界面下，可用以下过滤函数将无障碍树快照转为安全纯文本：

```js
function postText(snapshot) {
  const wanted = /data item \((行标题|列标题)\) |data item \(项\) [\d.,%—]+$|更新于 \d+\/|登录已过期，重新连接|已显示 \d+ \/ 共 \d+ 条/
  const text = snapshot.split('Document text:')[0].split('\n')
    .map(line => line.trim()).filter(line => wanted.test(line))
    .map(line => line.replace(/^\d+ [^()]+\([^)]+\) /, '')).join('\n')
  if (/https?:|xsec_token/i.test(text)) throw Error('需移除网址或令牌')
  return text
}
```

3. 打开 `http://127.0.0.1:18736/#sync`，展开「导入 AI 整理的帖子明细」，粘贴纯文本后先点击 **「校对 ChatCut」** 核对新增/更新/跳过数量与缓存提示，确认无误再点击 **「确认同步 ChatCut」**。
4. 若多平台账号名称不同，可在「工作台设置 → ChatCut 账号名」中用逗号填写多个账号名（留空时默认自动匹配）。
5. 同步会自动保护历史数据：旧日期不覆盖新数据、零播放不覆盖有效旧播放；单帖涨粉与 5 秒完播率若 ChatCut 未提供，则自动沿用创作者后台报表的同期数据与分母。

---

## 三、开发与重新编译前端

日常使用无需安装 Node.js（仓库已附带编译好的 `web/app.js`）。  
如需二次开发前端（修改 `source/app.jsx`）：

```bash
cd source
npm ci
npx esbuild app.jsx --bundle --minify --outfile=../web/app.js
```

刷新浏览器即可生效。
