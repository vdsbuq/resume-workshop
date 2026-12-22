import assert from 'node:assert/strict';
import test from 'node:test';
import {recoverRequirements, type JobRecord} from '../lib/job-feed';
import {emptyAvailability, scheduleMatch} from '../lib/job-preparation';

const job:JobRecord={
  id:'shixiseng-inn_test',title:'运营实习',company:'测试企业',city:'杭州',
  published:'',collectedAt:'',url:'https://www.shixiseng.com/intern/inn_test',
  requirements:'本科，3天／周，实习3个月',duties:'',
};

test('实习僧历史记录保留学历与出勤摘要，按章节分离要求和职责',()=>{
  const original=Object.freeze({...job,duties:[
    '负责活动策划。','一、基本条件','本科在读','二、能力要求','熟悉Excel',
    '三、工作内容（对应要求）','文档归档','任职要求\u200b','良好沟通能力','其他福利：提供实习补贴',
  ].join('\r\n')});
  const result=recoverRequirements(original);
  assert.equal(result.requirements,job.requirements+'\n本科在读\n熟悉Excel\n良好沟通能力');
  assert.equal(result.duties,'负责活动策划。\n三、工作内容（对应要求）\n文档归档\n其他福利：提供实习补贴');
  assert.equal(recoverRequirements(result),result);
  assert.equal(original.requirements,job.requirements);
});

test('支持整行标题、括号和行内冒号，正文中的要求不切段',()=>{
  const result=recoverRequirements({...job,requirements:'',duties:'采访写作。工作要求：新闻或中文专业【语言要求】英语流利\n工作时间：周一至周五'});
  assert.equal(result.duties,'采访写作。\n工作时间：周一至周五');
  assert.equal(result.requirements,'新闻或中文专业\n英语流利');
  for(const duties of ['根据客户要求整理材料。','收集客户要求：整理表格','及时分析工作要求。','协助整理岗位要求登记表','工作要求：\n其他福利：有餐补']){
    const record={...job,duties};
    assert.equal(recoverRequirements(record),record);
  }
});

test('已有完整要求及其他招聘来源的记录不变',()=>{
  const record={...job,duties:'负责开发。技能要求：Python'};
  for(const original of [{...record,requirements:'有项目经验优先'},{...record,url:'https://www.nowcoder.com/intern/test'}]){
    assert.equal(recoverRequirements(original),original);
  }
});

function check(requirements:string,days='',months=''){
  return scheduleMatch({...job,requirements},{...emptyAvailability,days,months}).status;
}

test('按可出勤的最低天数和实习月数比较，兼容全角字符和区间',()=>{
  for(const text of ['3-5天／周','３～５ 天 / 周','每周出勤3‑5天','三天至五天/周','每周至少三个工作日','一周最少出勤三天','3天/周']){
    assert.equal(check(text,'3'),'条件合适',text);
    assert.equal(check(text,'2'),'条件冲突',text);
  }
  for(const text of ['实习3个月到6个月','连续实习三至六个月','实习期３—６个月','至少3个月（可长期实习者优先）']){
    assert.equal(check(text,'','3'),'条件合适',text);
    assert.equal(check(text,'','2'),'条件冲突',text);
  }
  assert.equal(check('实习时间大于6个月','','6'),'条件冲突');
  assert.equal(check('至少实习半年','','6'),'条件合适');
});

test('优先条件、上限或非出勤描述不作为硬性最低要求',()=>{
  for(const text of ['5天／周优先','每周最好五天','每周不超过4天','每周5-3天','实习期每月组织活动']){
    assert.equal(check(text,'2'),'需要确认',text);
  }
  for(const text of ['稳定实习6个月优先','6个月以上长期实习优先','工作交接周期1个月','实习期满3个月可开具证明']){
    assert.equal(check(text,'','2'),'需要确认',text);
  }
  assert.equal(check('每周3天，5天/周优先','3'),'条件合适');
  assert.equal(check('每周3天（5天更佳）','2'),'条件冲突');
});

test('摘要与正文的出勤要求不同，保留原文提示确认',()=>{
  const record=recoverRequirements({...job,requirements:'本科，5天／周，实习3个月',duties:'整理数据。要求：每周3-5天'});
  const result=scheduleMatch(record,{...emptyAvailability,days:'3'});
  assert.equal(result.status,'需要确认');
  assert.deepEqual(result.evidence,['5天／周','每周3-5天']);
  assert.equal(scheduleMatch(record,{...emptyAvailability,days:'2'}).status,'条件冲突');
  assert.equal(scheduleMatch(record,{...emptyAvailability,days:'5'}).status,'条件合适');
});
