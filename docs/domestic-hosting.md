# 局域网演示与国内服务器部署

同学和你在同一个 Wi-Fi 下，临时演示可以用局域网。需要在校外随时打开，则要把站点放在一台同学能访问的服务器上。两种方式都能从站点自己的磁盘读取岗位，无需在打开页面时连接 GitHub 或 Cloudflare。

## 同一网络内演示

在项目根目录使用 Node.js 24 和 pnpm。首次安装运行 `pnpm install --frozen-lockfile`。修改页面或代码后重新构建一次，只更新岗位文件时可跳过构建。

```sh
pnpm build
pnpm start:lan
```

1. 等终端显示服务已就绪，把含 `/career` 的地址发给同一局域网的同学。简历编辑器在同一地址的根路径 `/`。
2. 用手机连接同一 Wi-Fi，关闭移动数据后打开该链接。浏览器能看到岗位且能打开详情，即可用于演示。换网络后请重新启动并分享新地址。
3. 保持电脑开机和终端运行，结束时按 Ctrl+C。其他人无法在你的电脑关机后继续访问。

脚本只监听选中的内网 IPv4 地址，按名称排除常见代理与虚拟网卡。可用 `pnpm start:lan --list` 查看候选地址。若有多张网卡，使用与你的 Wi-Fi 或网线对应的那一条，例如 `pnpm start:lan 192.168.1.28`，请替换为终端列出的实际地址。

如果电脑能打开而手机打不开，请确认设备间允许互访。部分校园网、访客网络会隔离设备，可改用可信的个人热点。脚本不会修改防火墙或网络设置。此方式使用 HTTP，演示时请用示例简历，避免输入真实个人资料或演示口令。

## 国内服务器上提供固定链接

以下示例使用一台能长期运行 Node.js 和 Python 3、有持久磁盘的 Linux 主机。可以先向学校询问课程服务器。域名、HTTPS 和公网访问条件由主机提供方确定。局域网启动命令不会自动申请服务器或创建公网域名。

1. 将项目源码、锁文件及 `data/` 中已收录的 JSON 文件放到主机的 `/srv/resume-workshop`。不要上传本机的 `.env.local`、`.git/`、`node_modules/`、`.next/` 和个人备份。
2. 以普通服务账号在项目目录执行下列命令，后续由服务管理器以同样的工作目录运行 `pnpm start`。

```sh
cd /srv/resume-workshop
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

3. 由服务器的 HTTPS 反向代理把站点转发给 `http://127.0.0.1:3000`。保留原始 Host 请求头，确保站点的 AI 接口能校验请求来源。只需公开代理入口。若要启用润色，在主机的服务端环境单独设置 `DEEPSEEK_API_KEY` 和 `DEMO_PASSWORD`，不要把它们写进前端。
4. 为同一账号设置定时采集。下例适用于装有 cron 和 flock 的 Linux 环境。确保服务账号对 `data/` 有读写权限，使用持久目录保留采集结果，更新代码时避免让旧数据覆盖该文件。

```cron
23 */6 * * * cd /srv/resume-workshop && flock -n data/collect.lock python3 scripts/collect_jobs.py >> data/refresh.log 2>&1
```

5. 先在主机本地检查 `http://127.0.0.1:3000/api/jobs`。正常应看到 `"delivery":"local"`，并可对照 `lastRunAt` 和 `data/jobs.json` 检查更新。再用手机的移动网络打开正式域名的 `/career`，确认校外能访问后再分发链接。

本机 Windows 定时任务和 GitHub Actions 不会改动这台主机上的文件。更新招聘需要主机能访问招聘平台，AI 功能需要能访问 DeepSeek。站内筛选、经历整理和简历编辑可独立使用。

## 排查岗位来源

| 接口中的 delivery | 当前使用的数据 |
| --- | --- |
| `local` | 站点所在主机的实时文件 `data/jobs.json`。本地开发和自建 Node 服务默认使用它。 |
| `remote` | 现有 Workers 环境显式设置 `JOBS_SOURCE=github` 后读取的 GitHub 文件。国内自建主机无须设置该变量。 |
| `fallback` | 文件缺失、格式异常或远端读取失败时使用随构建保存的副本。请核对主机工作目录、文件权限和采集日志。 |

不同域名或 IP 的浏览器存储彼此独立。换地址前请先导出简历及实践记录，到新站点再导入。
