# 大学生求职准备站

**[找实习](https://vdsbuq-resume-workshop.ms.show/career) · [编辑简历](https://vdsbuq-resume-workshop.ms.show/) · [魔搭创空间备用入口](https://www.modelscope.cn/studios/vdsbuq/resume-workshop)**

国内站用浏览器打开即可，无需登录。选一个岗位，查看企业要求和相关项目、竞赛、证书，再整理自己的经历。简历可导出为 PDF。

## 需求与课程关联

这是《大数据与管理决策》课程的 Vibe Coding 项目。我从公开招聘信息中整理岗位要求，统计企业提到各项技能的频率，帮助同学对照已有经历，决定下一步学什么、做什么项目。

在「找实习」展开「技能需求统计」，可以查看当前筛选范围内有多少家企业、多少条岗位提到某项技能，并核对招聘原文。

自行配置 DeepSeek 后，可在简历页展开「岗位分析与求职决策」，粘贴职位描述并输入演示口令，对照简历查看每项要求对应的经历和改进建议。

分析仅发送岗位描述和经历、技能等材料，跳过简历的姓名和联系字段。正文中自行填写的个人信息仍可能被发送。结果暂存于当前页面，不纳入简历备份。接口为 `POST /api/polish` 的 `action: "analyze"`，分析材料上限 16,000 字。

## 部署与演示

国内站使用[魔搭创空间免费 CPU](docs/modelscope.md)。同一网络内演示见[局域网启动说明](docs/domestic-hosting.md)。[旧版 Cloudflare 站点](https://resume-workshop.resume-workshop.workers.dev/career)在部分网络下无法直连。

点击岗位列表上方的更新时间，可查看最近一次采集结果。国内站运行时每 6 小时采集一次，休眠后可能延迟。仓库的 [GitHub Actions 采集任务](https://github.com/vdsbuq/resume-workshop/actions/workflows/refresh-jobs.yml) 独立运行，两处数据的更新时间可能不同。

<details>
<summary>旧版界面与 Cloudflare 部署方法</summary>

![旧版简历编辑器](docs/preview.jpg)

使用 OpenNext 适配，运行 `pnpm cf:build` 后运行 `pnpm cf:deploy`。服务端配置通过 Wrangler Secrets 设置 `DEEPSEEK_API_KEY` 和 `DEMO_PASSWORD`，不能提交到仓库。Windows 如遇符号链接权限错误，可在临时目录使用 npm 普通依赖布局构建，保留原仓库不变。已构建的产物可以使用 `wrangler deploy --no-autoconfig` 发布，避免重复框架检测。

</details>

## 基本用途

按专业、岗位方向、企业和课表筛选实习。点开岗位后，可以核对招聘原文，挑选项目练习，了解竞赛和证书要求。完成实践后，可把经历整理成 A4 简历。简历保存在当前浏览器中。

## 功能

- 基本信息、教育背景、项目竞赛、实习社团和技能证书五个模块。
- 经历新增、删除、上下排序；空模块自动隐藏。
- 青蓝校招、雾蓝双栏、黑白学术、松绿年表、豆沙手记五套模板。选择时可对照当前内容的缩略图，点击预览区的放大镜查看细节。
- 实时预览、浏览器自动保存、JSON 备份导入导出。
- A4 打印／另存为 PDF；电脑双栏编辑，手机切换编辑和预览。
- DeepSeek 真实 AI：润色表达、精简字数、提出补充问题。
- AI 原文对比、采纳、保留原文及撤销最近一次采纳；检测旧建议，避免覆盖后续修改。

## 设计思路

采用 Next.js App Router + React + TypeScript。前端使用同一份简历数据驱动表单与模板，切换模板只改变外观，不修改内容。`localStorage` 保存编辑进度，带版本号的 JSON 文件用于跨设备备份；导入时先校验再确认替换。

服务端 `POST /api/polish` 验证演示口令，仅将选中的经历发送到 DeepSeek，密钥不进入网页代码。AI 只辅助表达，不替代事实核对。编辑和导出不依赖 AI 可用性，因此未配置密钥时仍能完成核心流程。

PDF 复用网页简历结构，通过打印样式隐藏编辑界面，设置 A4 页面和边距，减少屏幕与导出内容不一致的问题。使用系统中文字体，不依赖远程字体下载。

## 本地运行

需要 Node.js 20.9 或以上版本和 pnpm。推荐 Node.js 22/24。

```sh
pnpm install
pnpm dev
```

在本机打开[实习岗位](http://127.0.0.1:3000/career)或[简历编辑器](http://127.0.0.1:3000/)。

如需 AI，复制 `.env.example` 为 `.env.local`，填写：

```dotenv
DEEPSEEK_API_KEY=你的密钥
DEMO_PASSWORD=你设置的演示口令
DEEPSEEK_MODEL=deepseek-flash
```

`.env.local` 被 Git 忽略，不要提交、截图或公开真实值。修改配置后重新启动服务。没有配置时 AI 会明确提示尚未配置，不会返回伪造结果。

```sh
pnpm test
pnpm typecheck
pnpm build
pnpm start
```

## 使用方法

1. 加载虚构示例，或清空后填写自己的信息。
2. 在五个模块间切换，增加和调整经历。
3. 点击经历下方「AI 帮我写得更好」，输入演示口令，选择操作。
4. 核对建议的事实后采纳，或保留原文。
5. 选择模板，点击「导出 PDF」。在浏览器打印窗口中选择「另存为 PDF」、A4、100% 缩放，关闭页眉和页脚。
6. 定期下载备份；换设备或清理浏览器前尤其需要备份。

## 备选部署说明：Netlify

在 Netlify Free 账号中导入本 GitHub 仓库，使用仓库内 `netlify.toml`：构建命令为 `pnpm build`，发布目录为 `.next`，Node.js 版本为 22。Netlify 自动适配 Next.js 的页面与服务端接口，不应把项目当作纯静态网站部署。

在 Netlify 环境变量设置中填写 `DEEPSEEK_API_KEY`、`DEMO_PASSWORD` 和 `DEEPSEEK_MODEL`，允许服务端 Functions 使用，随后重新部署。不要使用 `NEXT_PUBLIC_` 前缀。密钥和演示口令不进入仓库。

发布后验证在线页面、AI、备份和打印，并将实际地址填入 README 顶部。免费方案有使用额度，应关注控制台用量。

参考：[Netlify Next.js 支持](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/)。

## 备选：部署到 Vercel

1. 将代码提交到自己的 GitHub 仓库，包含 `pnpm-lock.yaml`，不上传 `node_modules`、`.next` 和任何真实密钥。
2. 在 Vercel 中导入该仓库，框架选择 Next.js，根目录为仓库根目录。
3. 配置服务端环境变量 `DEEPSEEK_API_KEY`、`DEMO_PASSWORD`、`DEEPSEEK_MODEL`，不要使用 `NEXT_PUBLIC_` 前缀。
4. 部署后验证公开地址能在未登录窗口打开，再测试编辑、导出和 AI。
5. 将真实在线地址添加到本 README 顶部；演示口令私下分享，不写入仓库。

参考：[Vercel GitHub 部署](https://vercel.com/docs/git/vercel-for-github)、[DeepSeek API](https://api-docs.deepseek.com/)。

## 接口

`POST /api/polish`：请求头 `x-demo-password`；JSON 请求体 `{ "action": "polish | shorten | suggest", "text": "经历文本" }`。成功返回 `{ "suggestion": "建议内容" }`，失败返回 `{ "error": "中文错误说明" }`。

单次经历限制 2,000 字，服务端请求超时 45 秒。口令错误、参数错误、未配置、供应商故障均有明确处理，不返回上游密钥或原始错误信息。

## 验证与局限

自动测试覆盖备份往返、损坏格式、重复编号、超量条目、AI 参数/口令/配置校验，以及模拟服务成功、超时和异常返回。模拟接口测试不等同于真实 DeepSeek 联调。

- 浏览器保存不等于云端同步；清理浏览器数据会丢失简历，请下载备份。
- AI 输出可能不准确；提示词限制不能保证绝无编造，采纳前必须核对。
- 口令保护适合小范围课程演示。10 秒间隔在浏览器端实现，只防止重复点击，不是服务端限流或费用硬上限。不要把口令公开传播。
- 首版不设数据库、账户或全站调用配额。面向大量公众开放前应增加持久化限流与费用控制。
- PDF 分页由浏览器处理，较长经历可能跨页；正式使用前检查打印预览。双栏长文尤其需要检查。
- 不同设备的系统字体和打印选项可能导致排版差异。

## Vibe coding 过程

先与 AI 讨论场景、功能边界和验收标准，再由 AI 辅助实现，经过类型检查、构建、自动测试与浏览器交互验证后迭代。项目强调可运行的完整流程、真实数据表达和清晰的前后端职责。

## 模板设计参考

参考 [Harvard 简历资源](https://careerservices.fas.harvard.edu/resources/?ctag%5B%5D=resume-cv-cover-letter-templates&shared_category=student) 的条目式信息组织，以及 [Overleaf 简历模板集](https://www.overleaf.com/latex/templates/tagged/cv) 中简约、学术和现代风格的设计方向。本项目独立实现 CSS 排版，不复制第三方模板代码或声称官方授权。五套模板共享同一份数据，切换后保存、备份与导入均保留模板选择。打印使用对应模板样式，较长内容仍需检查分页。

示例简历含原创插画头像，人物、院校、企业、经历与成果均为虚构，仅用于展示排版。已有编辑记录不会自动被新示例覆盖；点击“加载示例”并确认可查看新版，操作前请备份自己的内容。

## 岗位需求与实践规划

岗位页支持按公司、职位、城市组合搜索，现有 33 个岗位方向。点开「专业背景」，可以按学科浏览，也可以输入专业名、常用简称或代码，例如“信管”“大数管”“080910T”。

专业目录来自教育部[《普通高等学校本科专业目录（2026 年）》](https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/t20260427_1434931.html)，收录 13 个门类的 883 个专业。选择专业后，优先显示岗位名称或任职要求中提到该专业的岗位，再按相关关键词和方向排序。专业与岗位的对应关系由项目整理，仅供探索。部分专业暂无直接对口的岗位，仍可查看其他方向。

目录已随项目保存，日常运行无需下载。需要复核时，可下载教育部通知中的 PDF，在安装了 PyMuPDF 的环境运行 `python scripts/import_majors.py 文件路径.pdf` 重建 `data/majors.json`。该脚本按 2026 年表格结构校验。

流程：选择岗位和企业 → 查看有来源的招聘要求 → 输入真实经历并确认能力准备情况 → 获取自主练习步骤、成果清单与学习资源。当前使用关键词规则，不是AI能力评分；没有写到不代表不会。实践勾选由用户自行记录，不代表认证。已有简历编辑、模板、PDF和AI功能保留。

数据来自百度招聘官网、牛客和实习僧的公开页面。列表默认隐藏截止、明确失效，以及读取失败且上次成功核查距今超过 7 天的岗位。勾选「包含历史岗位」可以查看保留的旧记录。平台刷新日期与企业发布日期分别记录，最新投递状态以原链接为准。

经历、筛选、能力确认、实践记录自动保存在当前浏览器，支持JSON备份与恢复；未提供账号云同步。清除浏览器数据前请下载备份。

### 数据更新

GitHub Actions 的 `.github/workflows/refresh-jobs.yml` 计划每 6 小时执行一次，预定时间为北京时间 02:23、08:23、14:23、20:23。采集器每轮检查百度实习列表和轮换的实习僧关键词，最多核查 100 个详情页，优先新链接和较久未核查的岗位。每个岗位的实际复查间隔取决于库中条数、网络和调度情况。

页面每 5 分钟读取一次 `/api/jobs`。「重新读取岗位库」获取已采集的快照。开发环境、自建 Node 和魔搭容器默认读取同机文件，显式设置 `JOBS_SOURCE=github` 才会读取 GitHub。读取失败时回退到构建快照。魔搭容器运行时自行采集，休眠后再次启动会检查是否需要补采。

单页超时或部分网关错误会重试一次。少数页面失败时保留已有记录，任务摘要显示各站点核查数量和异常。若详情读取成功率低于一半、没有可更新的岗位或任务严重超时，任务失败并保留原快照。测试和推送失败仍会报错。

本地执行 `python scripts/collect_jobs.py`。首次扩充可用 `python scripts/collect_jobs.py --expand` 搜索所有关键词，仍限制为 100 个详情页。也可用 `--url` 指定支持的详情页。请求前检查 robots 规则，详情页之间间隔 2 秒。结果写入 `data/jobs.json` 及不提交的本地 SQLite 文件。

可选Windows本地任务：运行 `powershell -ExecutionPolicy Bypass -File scripts/install-local-refresh.ps1`，默认Python路径为 `D:\anaconda\pythonw.exe`，可用 `-Python` 调整。任务名 `ResumeWorkshopRecruitmentRefresh`，每6小时运行，需电脑开机且当前用户登录。日志在 `data/refresh-logs/`，保留20次。停止任务：`Disable-ScheduledTask -TaskName ResumeWorkshopRecruitmentRefresh`。线上定时任务不依赖本机。

### 构建与验证

运行 `pnpm test`、`pnpm typecheck` 和 `python -m unittest discover -s tests -p "test_*.py"`。Cloudflare沿用OpenNext适配器。Windows无符号链接权限时，在PowerShell当前会话设置 `$env:NODE_OPTIONS='--require=./scripts/windows-build-links.cjs'` 后执行 `pnpm run cf:build`；该脚本仅为构建目录生成junction，避免管理员权限要求。其他系统可直接构建。

### 竞赛与证书

点开岗位再查看项目、竞赛和证书建议。赛事和考试资料人工整理，报名时间及资格请核对主办方和学校通知。已结束的赛题仍可用作项目练习。
