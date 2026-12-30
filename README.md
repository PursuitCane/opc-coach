# OPC Coach · 项目工作台

面向"一人公司/独立创业者"的 AI 创业陪伴教练。黑客松 demo。

上传 PDF/Markdown 材料，教练读完给出五维度评估、追问、优化商业计划、沉淀成长记录。

## 六个 Tab

1. **商业分析**：五维度评分（市场机会 / 客户价值 / 商业模式 / 竞争壁垒 / 获客能力）+ 亮点 / 问题 / 两周行动建议
2. **优化商业计划**：AI 找出 4 个信息缺口 → 用户答题 → 生成带 TOC 的 v2 计划书
3. **苏格拉底式追问**：教练不给答案，只把问题推到能被回答的地方；流式回复
4. **成长记录**：把对话总结成日记条目 + 28 天热力图 + 教练的一句话
5. **服务市场**：按最弱维度排序的教练/社群卡片（静态）
6. **材料管理**：只读展示上传的材料

## 技术栈

- Vite + React 19 + TypeScript
- `zustand` + `persist` → localStorage（刷新保留全部状态）
- Node + Express（同一服务提供登录 API 和构建后的前端）
- MySQL（用户与一次性邮箱验证码）
- Resend（验证码邮件投递）
- 腾讯云 COS（材料原文件存储）
- `pdfjs-dist` — 浏览器端 PDF 解析
- `react-markdown` — 计划书渲染
- 手写 SVG 雷达图
- AI：OpenRouter（OpenAI 兼容），默认模型 `deepseek/deepseek-v4-flash-0731`

## 本地运行

```bash
npm install
cp .env.example .env   # 填入 Resend、数据库和 AI 配置
npm run dev:api        # 终端一：Node API，默认 :8787
npm run dev            # 终端二：Vite，默认 :5173
```

生产部署时，先执行 `npm run build`，再执行 `npm start`。Node 会同时提供 `/api/*` 和 `dist/` 下的前端页面，适合作为一个 Zeabur 服务部署。

### 环境变量

- `MYSQL_URL`：MySQL 连接串，例如 `mysql://USER:PASSWORD@HOST:3306/opc_coach`。
- `AUTH_SESSION_SECRET`、`AUTH_CODE_SECRET`：两条不同的随机长字符串。
- `RESEND_API_KEY`：仅服务端使用的 Resend API key。
- `EMAIL_FROM`：Resend 已验证域名下的发件人，例如 `OPC Coach <login@example.com>`。
- `COS_SECRET_ID`、`COS_SECRET_KEY`：腾讯云 API 密钥，仅服务端使用。
- `COS_REGION`：COS 存储桶地域，例如 `ap-guangzhou`。
- `COS_BUCKET`：COS 存储桶名称（包含 AppID 后缀）。
- `OPENROUTER_API_KEY`：OpenRouter API key（`sk-or-v1-…`），仅 Node 服务端使用。
- `OPENROUTER_BASE_URL`：OpenRouter 接口地址，默认 `https://openrouter.ai/api/v1`。
- `OPENROUTER_MODEL`：OpenRouter 模型名，默认 `deepseek/deepseek-v4-flash-0731`。

AI 请求现在由 Node 服务端代理，密钥不会打进浏览器，也不需要配置 Vite 的构建参数。生产环境只需注入上述 `OPENROUTER_*` 运行时环境变量，并重启服务。

## 演示脚本

1. 登录页 → 获取邮箱验证码并登录
2. 拖 PDF 或 Markdown 材料到空态页 → 输入项目名 → 创建
3. 4 步进度条走完（后台是真的 AI 分析）→ 落到分析页
4. 点某条行动建议的"带这条去追问" → 跳到 Chat，input 已预填
5. Chat 里问一句 → 教练流式回复
6. 回顶栏点"优化商业计划" → AI 生成 4 道题 → 填答案 → 生成 v2 计划书
7. Tab "成长记录" → 点"总结这次对话" → 追问被压成一条日记
8. Tab "服务市场" → 排在前面的是当前最弱维度对应的服务
9. 刷新浏览器 → 所有状态从 localStorage 恢复

## 结构

```
src/
  App.tsx                        # 按 screen 分发
  store/                         # zustand + persist
  lib/
    ai.ts                        # callAI / callAIJson / callAIStream
    pdf.ts / md.ts               # 材料解析
  prompts/                       # 各 tab 的 system + JSON schema
  screens/                       # Login / Empty / Creating / Workbench
  tabs/                          # Analysis / Plan / Chat / Diary / Market / Materials
  components/                    # Header / RadarChart / MarkdownView / FileDropzone
```

## 已知边界

- 只支持一个项目（demo 硬约束）
- 材料本轮不能追加/删除（Tab 6 只读）
- PDF/MD 单文件 ≤ 10MB
- 飞书/Notion/企微接入本轮不实现

## 访客版自动发布

推送到 `main` 后，[GitHub Actions](https://github.com/PursuitCane/opc-coach/actions/workflows/guest.yml) 会编译访客版、启动容器测试首页和健康接口，再把镜像推送到私有的 `ghcr.io/pursuitcane/opc-coach-guest`。标签为 `1.0.<工作流运行编号>`，每次新发布都有独立编号。请勿在其他工作流中复用这些标签。

Zeabur 集群中的 Keel 每分钟检查一次新版本。发现更高的补丁版本后，Keel 更新 `opccoach` 项目中的 `opc-coach` Deployment。新副本通过就绪检查后，集群再停止旧副本。凭据由集群的镜像拉取 Secret 管理，只需镜像读取权限。不要把凭据写入仓库。

[线上健康接口](https://opccoach.niumajunshi.com/api/health) 的 `revision` 是 Git 提交号，`version` 是发布标签。Actions 会核对两者并检查首页。发布后可在 [Zeabur](https://zeabur.niumajunshi.com/projects/opccoach) 查看运行副本和部署修订记录。若构建成功但验证超时，先查看镜像拉取事件和 Keel 日志。回退时在 main 还原相应变更并推送，以新版本号重新发布。

访客数据仅保存在当前浏览器。常规 `npm run build` 仍构建完整版，线上访客版使用 `npm run build -- --mode guest`。原有文件同步分支和脚本不参与镜像发布。
