# 小科智教 · 小学科学 3D 实验智能体

面向高校“AI+师范生教学技能创新”大赛打造的本地零依赖 Web 多智能体项目，严格依据《义务教育科学课程标准（2022年版）》与教科版小学科学 1–6 年级实验课精选（11 册、26 单元、61 课）设计。

## 一、环境与启动命令

- **运行要求**：Node.js v18+（零第三方 `npm install` 依赖）
- **启动命令**：

```bash
cd 智绘科探3D
node server.mjs
```

启动后在浏览器打开：`http://localhost:3000`（如需更换端口，可设置环境变量 `PORT=3100`）。

## 二、API 配置说明

**10 大通用 3D 实验引擎 · 驱动 61 节高频实验课**。有站点免费通道时，未配置自有 Key 的访客自动使用 DeepSeek；其他环境默认开启演示兜底。通过本地服务打开时，十个引擎均使用随项目附带的 Three.js。教材目录中的 61 节课均可使用离线实验台；自定义主题仍可通过 AI 沙盒生成。

如需启用**「实时 AI 模式」**（实时生成任意课标的 3D 方向卡、AI 实时 3D 沙箱代码生成与报错自愈、自然语言直控 3D 参数）：
1. **方式 A（推荐，无前端明文密钥）**：在启动前设置环境变量：
   - Windows PowerShell：`$env:GEMINI_API_KEY="你的Gemini密钥"; node server.mjs`
   - macOS / Linux：`GEMINI_API_KEY="你的Gemini密钥" node server.mjs`
2. **方式 B（页面设置弹窗）**：点击右上角「⚙️ API 设置」，支持 **Google Gemini**（默认 `gemini-2.5-flash`）与 **OpenAI 兼容接口**（内置 DeepSeek / 通义千问 / 豆包火山方舟一键预设），可点击「🔌 测试连接」即时验证。

## 三、大赛演示录屏三步流程（约 2 分钟）

1. **① 一句话智能体备课（或按课表选课）**：
   - 在首页输入备课需求，或点一项能力填入示例再发送。智能体会编排课堂 3D 演练剧本并打开备课工作台。实验广场的课例可直接打开，完整课表可在教材目录按册次、单元和核心概念筛选。
2. **② 挑选 3D 构建方向（先谋后动）**：
   - 在智能体生成的 A（控制变量器材实验台）、B（3D 结构剖切与原理可视化模型）、C（故障排查/生活情境互动探究）三张差异化方向卡中任选其一，补充一句个性化需求（如“加上月球重力对比”），点击 **`🚀 按选定方向构建 3D 实验台`**。
3. **③ 进入 3D 实验台与 AI 互动**：
   - 在左侧 66% 3D 舞台实操（单摆 15s 标准计时自动入表 / 点击 3D 单刀开关体验短路红光警报 / 0°–180° 平滑剖切地球与四圈层高亮 / 太阳系公转调速与沙箱报错自愈）。
   - 电路、单摆、力学和光学提供「标准探究」「正向试错」「逆向溯源」。可把试错数据记为对照，也可观察 3D 异常现场，判断嫌疑步骤并一键修正重演。
   - 在右侧「AI 课堂实验助教」输入指令（如“模拟测力计没归零”）。实验表有两组不同条件的数据后，可让助教引导课堂归纳。「导出课件 / 教案」可下载整套互动 PPT、单页 PPT、教师教案和学生实验单，还可复制白板直达链接或扫码进入课堂。

运行 `node verify.mjs` 可校验语法、课表、故障模型、审核台接口和导出。安装 Chrome 和 Python Playwright 的环境可运行 `node verify.mjs --browser --offline-browser`，追加浏览器回归及断网冷启动测试。

## 四、公网免费部署（GitHub Pages / Cloudflare Pages / Vercel）

本项目可在本地零依赖运行 `node server.mjs`，也可部署到静态托管服务。

1. **GitHub Pages（纯静态托管，国内网络通常更易直连）**：
   - 采用 `gh-pages` 分支托管 `public/` 目录（已内置 `public/.nojekyll`）。项目子路径和自定义根域名均可直接加载静态资源。
   - 合并源码改动后，可以用 `public/` 当前的目录树创建 `gh-pages` 的后续提交，再正常推送：
     ```bash
     git fetch origin gh-pages
     pages_commit=$(git commit-tree HEAD:public -p origin/gh-pages -m "Publish public")
     git push --atomic origin main "$pages_commit:refs/heads/gh-pages"
     ```
   - **能力说明**：课表、十大内置 3D 引擎和课件导出可在静态站点使用。实时 AI 由浏览器直连支持 CORS 的模型接口，密钥仅保存在当前浏览器。
2. **Cloudflare Pages（静态资源 + 可选 DeepSeek Functions）**：
   - 项目根目录使用仓库根，构建输出目录设为 `public`，无需构建命令。`functions/api/chat.js` 提供同源接口，`public/_routes.json` 将 Functions 用量限制在该路由。
   - 在 Cloudflare 的 D1 创建数据库，用 `functions/ai_quota.sql` 初始化表。进入 Pages 项目的 Settings → Bindings，为 Production 添加该数据库，变量名用 `AI_QUOTA`。
   - 在 Settings → Variables and Secrets 中将 `DEEPSEEK_API_KEY` 添加为生产环境 Secret。可选变量为 `DEEPSEEK_BASE_URL`（默认 `https://api.deepseek.com/v1`）和 `DEEPSEEK_MODEL`（默认 `deepseek-chat`）。保存后重新部署。密钥不可写入代码或提交本地 `.dev.vars`。
   - `GET /api/chat` 公开服务状态，配置完成后可用响应头 `X-RateLimit-Remaining` 核验余额。每个 IP 每日最多预留 30 次请求，UTC+8 零点重置。无效请求不扣次数，已发往上游的请求占用额度，包括上游超时。自有 Key 不使用站内额度。
   - GitHub Pages 使用 `public/api/chat` 的静态状态响应，继续离线演示或浏览器直连；部署不需要填写密钥。
3. **Vercel 全栈部署（静态站点 + `/api/chat` 服务端代理）**：
   - 仓库已内置 `vercel.json`（托管 `public/`）及 `api/config-status.js`、`api/chat.js`（复用 `lib/chat_core.mjs`）。
   - 在 Vercel 控制台通过 `https://vercel.com/new/clone?repository-url=<你的仓库URL>` 一键导入，并在 Project Settings → Environment Variables 中配置可选的 `GEMINI_API_KEY`。默认 `*.vercel.app` 域名按静态站点处理。需要服务端代理与环境变量密钥时，可为该全栈部署绑定自定义域名。
