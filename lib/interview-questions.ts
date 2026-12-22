import {skillRules} from './career';

export type InterviewQuestion = {
  id:string;
  topic:string;
  question:string;
  source:string;
  experience:string;
  followUp:string;
};

type Vacancy = {title:string; requirements:string; duties?:string};

// Keep the answer key independent of the order of rules, matches and questions.
const scenarios:Record<string,[id:string, question:string, followUp:string]> = {
  SQL: ['sql','一张表里每行是一件商品。用SQL统计每天有多少人下单，你会怎么写？','同一个人一天买了两次，怎么检查有没有重复计算？'],
  Excel: ['excel','两份Excel表里的销售总额对不上，你会先查哪里？','同一订单有多件商品，怎么分辨哪些行真的重复了？'],
  Python: ['python','每天收到一批格式略有不同的表格，你会怎样用Python把它们合在一起？','有一份文件少了一列，怎么让同事知道哪些数据受影响了？'],
  '可视化': ['charts','要让同事一眼看出哪款商品的销量跌得最明显，你会画什么图？','如果各款商品原来的销量差距很大，你会怎么调整？'],
  '沟通协作': ['teamwork','两位同事对交付内容的理解不一样，明天就要交稿了，你会怎么办？','讨论结束后，怎样让大家知道各自要改什么？'],
  '前端开发': ['frontend','报名页在电脑上正常，但手机上看不到提交按钮，你会怎么排查？','修好以后，你会用哪几种屏幕和输入方式复测？'],
  '内容策划': ['content','一篇活动推文阅读量很高，报名的人却很少。你会先看哪些信息？','只能改一处，你打算改哪里？怎么知道改得有没有用？'],
  '产品分析': ['product','用户总是在注册的最后一步退出，你会怎么找原因？','如果只能改一个地方，你会依据什么来选？'],
  '用户研究': ['research','想弄清楚同学为什么很少用校园预约系统，你会先找谁聊？','怎样提问才能听到真实经历，避免暗示对方答案？'],
  '测试评估': ['testing','要测试一个限制报名人数的功能，你会设计哪些用例？','只剩一个名额时，两个人同时报名，你会核对哪些结果？'],
  '财务核对': ['finance','报销明细的合计数比凭证总额多了200元，你会怎么查？','如果差额来自跨月入账，怎样记录才能方便复核？'],
  '招聘与人才管理': ['hiring','三位候选人都只有同一个时间能参加面试，你会怎样协调？','时间变更后，怎么确认面试官和候选人都收到了通知？'],
  '法律检索': ['legal','同一条规定在两个网站上有不同的版本，你会怎么核实？','如果要查的是去年的事情，你还会确认哪些日期？'],
  '机械与控制': ['motion','机械臂仿真的位置和预期位置有偏差，你会先核对哪些参数？','怎么区分坐标系设置问题和运动轨迹问题？'],
  '嵌入式开发': ['embedded','传感器读数偶尔跳变，你会怎么定位问题？','怎样判断异常出在采样环节还是传输环节？'],
  '视觉与交互设计': ['design','第一次使用预约页面的人总找不到入口，你会怎样改？','如果有两版方案，你会请用户完成什么任务来做比较？'],
  '供应链管理': ['supply','畅销商品快断货了，供应商又要晚到三天。你会先核对哪些数据？','如果临时补货要加钱，你会怎么判断值不值得？'],
  '后端开发': ['backend','用户连续点了两次提交，你会怎么防止系统创建两笔订单？','如果第一次提交成功了，但用户没收到响应呢？'],
  '算法基础': ['models','模型在训练数据上表现很好，换一批数据就差很多，你会先查什么？','同一个用户有多条记录时，你会怎样划分训练集和测试集？'],
  '客户跟进': ['sales','客户询价后一直没回复，你下一次会怎么联系？','哪些迹象会让你决定暂时停止跟进？'],
  '商务报价': ['quote','两家供应商一家单价低，一家包运费，你怎么比较报价？','如果采购数量翻倍，原先的结论还成立吗？'],
  '行政与档案管理': ['admin','会议上临时调整了分工，你会怎样整理纪要？','一周后要查某项工作卡在哪一步，你会保留哪些记录？'],
  '翻译与本地化': ['translation','同一术语在产品页面和帮助文档里译法不同，你会怎么处理？','如果按钮放不下完整译文，你会怎么改？'],
  '文字校对': ['editing','稿件正文和表格里的数字不一致，发布前你会怎么核对？','怎么让下一位编辑知道你修改的依据？'],
  '新闻采编': ['reporting','两位受访者对同一件事的描述不一致，你会怎么核实？','截稿时仍有细节无法确认，你会如何处理这部分内容？'],
  '课程设计': ['teaching','一道题全班有一半同学做错了，你会怎么安排接下来的十分钟？','怎样检查学生是真的理解了，还是只记住了答案？'],
  '医学资料整理': ['literature','两篇文献给出的结论不同，你会对照哪些信息？','怎样整理出处，让同事能快速找到原文？'],
  '工程识图与算量': ['plans','图纸更新后，怎样确认哪些工程量需要重算？','怎么让复核人看出差额来自哪一次改动？'],
  '材料数据分析': ['materials','同一批材料的检测结果里有一个数值特别高，你会怎么处理？','在决定是否复测前，你还需要哪些原始记录？'],
  '农产品调研': ['market','同一种水果在不同平台上价格差了一倍，你会怎样做公平的比较？','如果只有一家平台在促销，你会如何记录价格？'],
  '能源数据分析': ['energy','某栋楼本周用电量突然增加，你会先查什么？','怎样判断变化和天气还是使用人数更有关？'],
  '视频剪辑': ['video','把一段三分钟的活动视频剪成30秒，你会保留哪些镜头？','观众大多在前五秒离开，你准备怎么改开头？'],
  '赛事执行': ['events','比赛当天有一块场地临时停用，你会怎样调整赛程？','如何避免同一支队伍被安排连续出场？'],
  '接待与预订': ['booking','两位客人同时收到最后一间房的预订确认，你会如何核实和处理？','如果暂时没有空房，你会怎样向客人说明安排？'],
  '店铺经营分析': ['store','店铺访问量涨了，订单量却没变，你会从哪里查起？','怎样判断是新客占比变了，还是商品页面出了问题？'],
  '关卡策划': ['levels','试玩者都卡在第二关，你会如何判断是难度过高还是提示不清？','如果只允许调整一个条件，你会改什么？'],
  '环境信息整理': ['environment','两家企业公开的用水量能直接比较吗？你会先核对什么？','如果两份报告覆盖的工厂范围不同，你会怎么标注？'],
  '空间制图': ['mapping','要画一张从宿舍步行十分钟能到达的自习室地图，你会怎么做？','地图上很近的两栋楼之间有围墙，怎么校验实际路线？'],
  '展览导览': ['exhibits','参观时间从半小时缩短到十分钟，你会怎么选展品和路线？','如果听众换成小学生，你会如何调整讲解？'],
};

// Clip around the actual match so a long paragraph cannot hide the evidence.
function excerpt(line:string, pattern:RegExp) {
  const index = line.search(pattern);
  const from = Math.max(0, Math.min(index - 32, line.length - 100));
  return line.slice(from, from + 100).trim();
}

const activity = /项目|课程|实习|社团|比赛|竞赛|负责|参与|制作|设计|开发|整理|实现|完成|统计|分析了|搭建|改进|调研了|组织/;
function experiences(material:string) {
  return material.split(/[\r\n。；]/).map(line=>line.trim())
    .filter(line=>line && !/^(?:技能|专业技能|技能证书)\s*[:：]/.test(line))
    .sort((a,b)=>Number(activity.test(b))-Number(activity.test(a)));
}

export function interviewQuestions(job:Vacancy, material:string):InterviewQuestion[] {
  const result:InterviewQuestion[] = [];
  const examples = experiences(material);
  const lines = [job.requirements, job.duties || ''].flatMap(text=>
    text.split(/[\r\n。；]/).map(line=>line.trim()).filter(Boolean)
  );

  const matches = skillRules.flatMap(({name,pattern})=>{
    const position = lines.findIndex(text=>pattern.test(text));
    const line = lines[position];
    if (!line || !scenarios[name]) return [];
    const [id,question,followUp] = scenarios[name];
    const example = examples.find(text=>pattern.test(text));
    const source = excerpt(line,pattern);
    const experience = example ? excerpt(example,pattern) : '';
    return [{position,item:{id,topic:name,question,followUp,source,experience}}];
  });
  // Prefer job-specific tasks over general teamwork and avoid reusing the
  // same sentence when the posting contains several distinct duties.
  const ordered = matches
    .filter(({item})=>item.id!=='content' || !matches.some(m=>m.item.id==='video' && m.item.source===item.source))
    .sort((a,b)=>Number(a.item.id==='teamwork')-Number(b.item.id==='teamwork') || a.position-b.position)
    .map(m=>m.item);
  const sources = new Set<string>();
  for (const item of ordered) {
    if(sources.has(item.source)) continue;
    result.push(item);
    sources.add(item.source);
    if (result.length === 3) break;
  }
  for (const item of ordered) {
    if (result.length >= 3) break;
    if (!result.includes(item)) result.push(item);
  }

  if (result.length < 2) {
    result.push({
      id:'first-task', topic:'岗位理解', source:(job.duties?.trim() || job.title.trim()).slice(0,100), experience:'',
      question:'假如明天入职，你想先接手哪项工作？第一步会找谁确认什么？',
      followUp:'一周后，你能交给带教老师什么具体成果？',
    });
  }
  if (result.length < 2) {
    result.push({
      id:'priorities', topic:'时间安排', source:'', experience:'',
      question:'两件任务都要在下班前交，时间只够做完一件。你会怎么办？',
      followUp:'如果另一位同事等着用你的结果，你会怎样和他商量？',
    });
  }
  const project = result.find(item=>activity.test(item.experience))?.experience
    || examples.find(line=>activity.test(line))?.slice(0,100) || '';
  result.push({
    id:'project',topic:'个人经历',source:'',experience:project,
    question:'选一件和这个岗位最相关的课程作业、社团活动或实习任务。你具体负责了哪一部分？',
    followUp:'挑一个你亲自做过的决定。你为什么这样选，后来怎么判断效果？',
  });
  return result;
}
