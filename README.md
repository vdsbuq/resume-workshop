# 大学生求职准备站

[找实习](https://vdsbuq-resume-workshop.ms.show/career) · [简历编辑器](https://vdsbuq-resume-workshop.ms.show/) · [魔搭创空间](https://www.modelscope.cn/studios/vdsbuq/resume-workshop) · [示例统计表](docs/skill-comparison.csv)

《大数据与管理决策》课程项目

最初我做了一个简历编辑器。课堂展示后，老师提到，很多同学写简历时最难的是拿不出和岗位对口的经历。于是我把项目往求职准备的前一步做了扩展。学生可以先看企业在招什么人，对照已有经历，再决定接下来做哪个项目、参加什么竞赛。

## 数据分析和产品实习，先练什么？

假设我会用Excel整理问卷，只有两周准备时间，想在数据分析和产品两个方向之间做选择。我可以在「找实习」里展开**技能需求统计**，把统计方向设为「数据分析实习」，对比方向设为「产品实习」。

![数据分析和产品实习的技能提及率对比](docs/skill-demand.png)

在[2026年12月22日的岗位样本](https://github.com/vdsbuq/resume-workshop/blob/e7493bcf3576b8536d2a230199033cc3f7d84b2d/data/jobs.json)中，有两个数字值得一起看。

- **数据分析方向**的9个岗位里，6个提到了SQL，来自6家企业。如果优先投这个方向，我会先用订单数据练习建表、关联查询和按月统计复购。
- **产品方向**的14个岗位里，10个提到了沟通协作，但这10个岗位来自同一家企业。我会再看其他公司的招聘原文，核实目标岗位更看重需求访谈、协作沟通还是数据分析。

提及率按岗位计算，每个岗位对同一项技能最多计一次。企业数按名称去重。一次招聘可能发布许多相似岗位，样本也受采集渠道和时间影响。这里的比例只描述这批岗位，不能直接推断整个行业的招聘偏好。

<details>
<summary>展开查看SQL对应的招聘原句和项目练习</summary>

![SQL对应的招聘要求与项目练习](docs/skill-evidence.png)

同样提到SQL，有的岗位要求能独立编写查询，有的将它列为优先条件。点击岗位名称可以看完整要求，点击「招聘原文」可以核对来源。

</details>

## 在网站上试一次

1. 进入[找实习](https://vdsbuq-resume-workshop.ms.show/career)，选择专业、企业或实习时间，也可以直接搜索 `上海 SQL`。想复现上面的方向对比，先清空搜索和企业筛选。
2. 展开「技能需求统计」，选两个方向。点击某项技能查看企业和招聘原句，选择「加入实践计划」。右上方可导出CSV。
3. 点开一个具体岗位，查看岗位要求、项目练习、竞赛、证书和面试练习。点击「对照我的经历」，标记自己已有实践、学过待实践或需要学习的技能。
4. 在「我的准备」记录实践步骤、个人分工和作品链接。完成后可整理为简历项目，核对内容，再选择模板导出A4简历。

![从岗位要求进入面试练习](docs/interview.png)

岗位收藏、投递记录、面试回答和简历保存在当前浏览器。换设备前，请分别导出求职准备和简历备份。演示空间休眠时，首次打开可能需要等待。页面数据会更新，岗位数和截图可能不同。

## 数据和设计

| 环节 | 做法 | 主要文件 |
| --- | --- | --- |
| 获取岗位 | 用Python采集百度招聘、实习僧和牛客的公开页面，保留来源链接、核查时间和岗位变动 | [采集器](scripts/collect_jobs.py) · [实习僧解析](scripts/shixiseng.py) |
| 整理数据 | 按岗位标识去重，区分岗位职责和任职要求，识别截止日期及来源失效状态 | [岗位数据](data/jobs.json) · [清洗与筛选](lib/job-feed.ts) |
| 比较方向 | 根据岗位名称划分方向，在任职要求里匹配技能，汇总岗位数、企业数和提及率 | [岗位方向](data/career-directions.json) · [统计方法](lib/skill-demand.ts) |
| 选择实践 | 根据目标岗位和个人确认的掌握情况推荐练习，记录作品和面试回答 | [项目建议](lib/project-recommendations.ts) · [实践计划](lib/practice-plans.ts) · [面试练习](lib/interview-questions.ts) |
| 整理简历 | 用同一份经历数据生成五套模板，支持导入、备份、预览和打印 | [简历数据](lib/resume.ts) · [简历页面](app/page.tsx) |

专业目录参考教育部[《普通高等学校本科专业目录（2026年）》](https://www.moe.gov.cn/srcsite/A08/moe_1034/s3882/202604/t20260427_1434931.html)，包含883个专业。项目整理了33个实习方向。专业与方向的对应关系用于筛选，实际可选岗位取决于本轮采集。竞赛和证书资料由人工整理，报名时间、资格和岗位状态以来源公告为准。

[GitHub Actions](https://github.com/vdsbuq/resume-workshop/actions/workflows/refresh-jobs.yml)计划每6小时运行一次，每轮最多核查100个详情页，分批发现新岗位、复查旧岗位。魔搭站点在容器内独立更新。页面展示最近一次数据状态，两端的更新时间可能不同。

统计默认排除已截止、已下架和最近一次核查失败的岗位。勾选「包含待核实岗位」后，可纳入最近7天内曾核查成功的待核实记录。某项技能的分母是所选方向全部纳入统计的岗位，包含没有匹配到任何技能的岗位。

## 本地运行

使用Node.js 24和pnpm 11。克隆后进入项目根目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

打开[本地岗位页](http://127.0.0.1:3000/career)或[本地简历页](http://127.0.0.1:3000/)。仓库自带岗位数据，首次运行无需启动采集或申请模型密钥。

**复算示例**　使用完整Git历史可读取上面引用的固定版本，按快照记录的采集时间判断岗位是否有效。

```sh
pnpm exec tsx scripts/compare-skills.ts --example
```

去掉 `--example` 可统计当前仓库中的数据。下载ZIP时可使用这种方式。结果字段与网页导出的[示例CSV](docs/skill-comparison.csv)一致。

**可选的AI功能**　如需简历润色和单条岗位分析，复制 `.env.example` 为 `.env.local`，配置服务端变量 `DEEPSEEK_API_KEY` 和 `DEMO_PASSWORD`，然后重启服务。选中的经历或分析材料会发送给模型服务，提交前请移除正文中的个人联系方式。技能统计、项目推荐、面试题和简历导出均可独立使用。

## 开发与验证

我用Vibe Coding完成开发。第一次展示后，我把「比较招聘要求」和「补充对口经历」作为主要任务。开发中借助AI编写页面、采集脚本和测试，再拿招聘原文、统计表和实际操作结果逐项核对。一个典型问题是部分职位页把学历和到岗要求放在摘要，真正的技能要求写在正文。项目会按小标题补取任职要求，并用测试检查岗位职责是否被误计。

- [测试与复核步骤](docs/verification.md)
- [魔搭部署与数据更新](docs/modelscope.md) · [局域网演示](docs/domestic-hosting.md)
- 简历排版参考[Harvard简历资源](https://careerservices.fas.harvard.edu/resources/?ctag%5B%5D=resume-cv-cover-letter-templates&shared_category=student)及[Overleaf模板目录](https://www.overleaf.com/latex/templates/tagged/cv)。简历示例使用虚构人物和经历。
