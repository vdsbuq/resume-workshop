# 在魔搭创空间部署大学生求职准备站

[找实习](https://vdsbuq-resume-workshop.ms.show/career) · [编辑简历](https://vdsbuq-resume-workshop.ms.show/) · [魔搭创空间备用入口](https://www.modelscope.cn/studios/vdsbuq/resume-workshop)

国内站使用 Docker 和免费 CPU，选择「仅公开体验」。访客无需登录，网站在容器内采集并读取岗位数据。当前未配置 DeepSeek，AI 润色和岗位分析暂不可用。

按[魔搭官方入门说明](https://modelscope.cn/posts/434564)，开通 Docker 创空间前需要绑定阿里云账号并完成实名认证。创建时只选标为免费的 CPU 资源。如果页面只有付费选项，先退出创建流程。

## 发布步骤

1. 在项目根目录运行 `python -X utf8 scripts/package_modelscope.py`，解压生成的 `output/resume-workshop-modelscope.zip`。打包范围由 `.dockerignore` 逐个文件列出。更新项目后如果多了代码文件，先把所需路径加入清单。
2. 登录[魔搭创空间](https://modelscope.cn/studios)，创建一个私有空间。上传解压目录中的文件和子目录，保留目录结构。确认 `Dockerfile` 和 `package.json` 位于空间根目录，且有 `app`、`lib`、`data`、`scripts` 四个目录。无需上传本机项目文件夹、压缩包或 `.env.local`。
3. 选择 **Docker** 和 **免费 CPU**，确认费用为零再部署。程序已设为监听 `0.0.0.0:7860`。如需使用简历润色，在空间设置里将 `DEEPSEEK_API_KEY` 和 `DEMO_PASSWORD` 分别添加为运行时密文变量。DeepSeek 调用可能另行计费，不配置也可浏览岗位和编辑简历。
4. 应用运行后将可见性改为「仅公开体验」，保留源码私有。用未登录的浏览器打开应用直链的 `/career`，试一次搜索和岗位详情。浏览器可能跳转到魔搭全屏页，分享时使用上方的短链接即可。
5. 在浏览器开发者工具的网络面板中查看 `/api/jobs` 请求，检查响应的 `delivery` 为 `local` 且 `jobs` 有数据。本次测试中，魔搭将默认的 curl 请求识别为 SDK 请求并返回 403，普通浏览器可以访问。

## 自动更新和休眠

容器先使用打包时的岗位快照。启动时如果 `/mnt/workspace/resume-workshop/jobs.json` 中的快照更新，则优先恢复。程序运行期间每六小时启动一次 `scripts/collect_jobs.py`，快照满六小时后重新启动容器会触发补采。采集与网站同时运行，部分来源异常时仍可查看已保存的岗位。

免费资源闲置后可能休眠，休眠期间无法按时采集。空间重启且持久目录不可写时，程序从安装包快照恢复。可以在运行日志中查找 `Recruitment refresh`，核对本轮核查结果。平台构建时仍需联网下载基础镜像、软件包和依赖库。

## 本地复核

如果本机 Docker 引擎已启动，在解压目录中运行以下两条命令，浏览器打开 [本机岗位页](http://127.0.0.1:7860/career) 即可试用。

```sh
docker build -t resume-workshop-cn .
docker run --rm -p 127.0.0.1:7860:7860 resume-workshop-cn
```
