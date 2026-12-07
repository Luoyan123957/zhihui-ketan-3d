# 智绘科探 3D · 基于 2022 新课标的小学科学 3D 实验教具智能体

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

系统默认开启**「演示兜底模式」**，21 节课可以直接使用单摆、电路、地球、光学、力学和太阳系六个内置引擎。3D 引擎通过 CDN 加载 Three.js，其余课例可浏览器材与交互蓝图，配置 API 后可生成该课的 3D 实验。

如需启用**「实时 AI 模式」**（实时生成任意课标的 3D 方向卡、AI 实时 3D 沙箱代码生成与报错自愈、自然语言直控 3D 参数）：
1. **方式 A（推荐，无前端明文密钥）**：在启动前设置环境变量：
   - Windows PowerShell：`$env:GEMINI_API_KEY="你的Gemini密钥"; node server.mjs`
   - macOS / Linux：`GEMINI_API_KEY="你的Gemini密钥" node server.mjs`
2. **方式 B（页面设置弹窗）**：点击右上角「⚙️ API 设置」，支持 **Google Gemini**（默认 `gemini-2.5-flash`）与 **OpenAI 兼容接口**（内置 DeepSeek / 通义千问 / 豆包火山方舟一键预设），可点击「🔌 测试连接」即时验证。

## 三、大赛演示录屏三步流程（约 2 分钟）

1. **① 课标教材选课（零打字 + 课标透视）**：
   - 在选课面板按册次、单元或核心概念筛选，勾选「仅看内置精雕 3D 实验课」可直接找免 Key 实验，也可点击顶部速达芯片（如 `⏱️ 五上·摆的快慢`、`💡 四下·简易电路`、`🌍 五上·地球的结构`、`🪐 六下·太阳系大家庭`）。
   - 查看右侧「2022 版新课标锚点透视卡」展示的核心概念、跨学科概念、学段进阶目标及观察类课文专业提示，点击 **`🧠 依据 2022 课标生成 3 个 3D 构建方向`**。
2. **② 挑选 3D 构建方向（先谋后动）**：
   - 在智能体生成的 A（控制变量器材实验台）、B（3D 结构剖切与原理可视化模型）、C（故障排查/生活情境互动探究）三张差异化方向卡中任选其一，补充一句个性化需求（如“加上月球重力对比”），点击 **`🚀 按选定方向构建 3D 实验台`**。
3. **③ 进入 3D 实验台与 AI 互动**：
   - 在左侧 66% 3D 舞台实操（单摆 15s 标准计时自动入表 / 点击 3D 单刀开关体验短路红光警报 / 0°–180° 平滑剖切地球与四圈层高亮 / 太阳系公转调速与沙箱报错自愈）。
   - 在右侧「AI 课堂实验助教」输入指令（如“把摆长调到 20cm 并开始 15 秒实验”），观察 `control_3d_scene` 实时驱动 3D 场景、查看《小学科学实验记录表》，至少记录两组不同条件后点击 **`✨ AI 引导全班总结规律`**，需要保存时点击右上角 **`📥 导出教案`**。

## 四、公网免费部署（GitHub Pages / Vercel）

本项目已内置双平台无改造部署配置，既可在本地零依赖运行 `node server.mjs`，也可发布为免费长期公网链接：

1. **GitHub Pages（纯静态托管，国内网络通常更易直连）**：
   - 采用 `gh-pages` 分支托管 `public/` 目录（已内置 `public/.nojekyll`），地址格式为 `https://<GitHub用户名>.github.io/<仓库名>/`。
   - 合并源码改动后，可以用 `public/` 当前的目录树创建 `gh-pages` 的后续提交，再正常推送：
     ```bash
     git fetch origin gh-pages
     pages_commit=$(git commit-tree HEAD:public -p origin/gh-pages -m "Publish public")
     git push --atomic origin main "$pages_commit:refs/heads/gh-pages"
     ```
   - **能力说明**：课表、方向卡、六大内置 3D 引擎、实验记录表与 `.md` 导出均可使用；GitHub Pages 会跳过 `/api/config-status`，开启「实时 AI 模式」后由浏览器直连支持 CORS 跨域的模型接口（密钥仅存当前浏览器 `localStorage`）。
2. **Vercel 全栈部署（静态站点 + `/api/chat` 服务端代理）**：
   - 仓库已内置 `vercel.json`（托管 `public/`）及 `api/config-status.js`、`api/chat.js`（复用 `lib/chat_core.mjs`）。
   - 在 Vercel 控制台通过 `https://vercel.com/new/clone?repository-url=<你的仓库URL>` 一键导入，并在 Project Settings → Environment Variables 中配置可选的 `GEMINI_API_KEY`。默认 `*.vercel.app` 域名按静态站点处理。需要服务端代理与环境变量密钥时，可为该全栈部署绑定自定义域名。
