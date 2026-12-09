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

系统默认开启**「演示兜底模式」**，21 节课可以直接使用单摆、电路、地球、光学、力学和太阳系六个内置引擎。通过本地服务打开时，五个原生引擎使用随项目附带的 Three.js，可离线运行。太阳系沙箱仍从 CDN 加载 Three.js。其余课例可浏览器材与交互蓝图，配置 API 后可生成该课的 3D 实验。

如需启用**「实时 AI 模式」**（实时生成任意课标的 3D 方向卡、AI 实时 3D 沙箱代码生成与报错自愈、自然语言直控 3D 参数）：
1. **方式 A（推荐，无前端明文密钥）**：在启动前设置环境变量：
   - Windows PowerShell：`$env:GEMINI_API_KEY="你的Gemini密钥"; node server.mjs`
   - macOS / Linux：`GEMINI_API_KEY="你的Gemini密钥" node server.mjs`
2. **方式 B（页面设置弹窗）**：点击右上角「⚙️ API 设置」，支持 **Google Gemini**（默认 `gemini-2.5-flash`）与 **OpenAI 兼容接口**（内置 DeepSeek / 通义千问 / 豆包火山方舟一键预设），可点击「🔌 测试连接」即时验证。

## 三、大赛演示录屏三步流程（约 2 分钟）

1. **① 一句话智能体备课（或按课表选课）**：
   - 在首页 Hero 输入自然语言备课需求（如 `给五年级备一节《摆的快慢》，重点突破“半摆当一摆”计数错误`）或直接点击示范芯片，智能体四步编排课堂 3D 演练剧本并直达备课工作台；也可在下方按册次、单元、核心概念筛选或启用「仅看内置精雕 3D 实验课」。
2. **② 挑选 3D 构建方向（先谋后动）**：
   - 在智能体生成的 A（控制变量器材实验台）、B（3D 结构剖切与原理可视化模型）、C（故障排查/生活情境互动探究）三张差异化方向卡中任选其一，补充一句个性化需求（如“加上月球重力对比”），点击 **`🚀 按选定方向构建 3D 实验台`**。
3. **③ 进入 3D 实验台与 AI 互动**：
   - 在左侧 66% 3D 舞台实操（单摆 15s 标准计时自动入表 / 点击 3D 单刀开关体验短路红光警报 / 0°–180° 平滑剖切地球与四圈层高亮 / 太阳系公转调速与沙箱报错自愈）。
   - 电路、单摆、力学和光学提供「标准探究」「正向试错」「逆向溯源」。可把试错数据记为对照，也可观察 3D 异常现场，判断嫌疑步骤并一键修正重演。
   - 在右侧「AI 课堂实验助教」输入指令（如“模拟测力计没归零”）。实验表有两组不同条件的数据后，可让助教引导课堂归纳。右上角「导出教案」会保存实验数据、试错案例与破案复盘。

运行 `node verify.mjs` 可校验语法、课表、故障模型、审核台接口和导出。安装 Chrome 和 Python Playwright 的环境可运行 `node verify.mjs --browser --offline-browser`，追加浏览器回归及断网冷启动测试。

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
