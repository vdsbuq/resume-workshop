import test from 'node:test';
import assert from 'node:assert/strict';
import {skillRules} from '../lib/career';
import {buildPracticePlans, type PracticeNeed} from '../lib/practice-plans';
import {exportPracticePlan} from '../lib/career-export';
import {parseCareerDraft} from '../lib/career-storage';

const skill = (name:string) => skillRules.find(s=>s.name===name)!;
const job = {
  id:'a', title:'分析实习', company:'甲公司', city:'上海', published:'', collectedAt:'',
  url:'https://example.com/job', requirements:'会用SQL。熟悉SQL查询。', duties:'',
};
const need:PracticeNeed = {
  ...skill('SQL'),
  evidence:[{job,text:'会用SQL'},{job,text:'熟悉SQL查询'}],
};
const progress = {'project:SQL':true,'SQL:0':true};

test('加入项目后未填写经历、岗位变动或已掌握时仍能找到自选练习',()=>{
  const plans=buildPracticePlans([],{},progress);
  assert.deepEqual(plans,[{...skill('SQL'),saved:true,evidence:[]}]);
  assert.deepEqual(buildPracticePlans([need],{SQL:'已有实践'},progress),[{...need,saved:true}]);
  assert.deepEqual(buildPracticePlans([], {Excel:'需要学习'}, {'project:未知':true}),[]);
});

test('自选与岗位练习重合时只列一次，移出自选保留对照、步骤和个人笔记',()=>{
  const draft=parseCareerDraft({
    version:1, step:2, jobId:'a', company:'甲公司', material:'课程练习',
    states:{SQL:'学过待实践'}, completed:progress, notes:{SQL:'订单核对'},
  });
  assert.deepEqual(buildPracticePlans([need],draft.states,draft.completed),[{...need,saved:true}]);
  draft.completed['project:SQL']=false;
  assert.deepEqual(buildPracticePlans([need],draft.states,draft.completed),[{...need,saved:false}]);
  assert.deepEqual(buildPracticePlans([],draft.states,draft.completed),[]);
  assert.equal(draft.completed['SQL:0'],true);
  assert.equal(draft.notes.SQL,'订单核对');
});

test('文件分别列出岗位依据和跨方向自选练习，重复证据只列一次，不把无关链接归给自选项目',()=>{
  const states={SQL:'需要学习'};
  const completed={'project:空间制图':true,'空间制图:1':true};
  const plans=buildPracticePlans([need],states,completed);
  assert.equal(plans.length,2);
  const text=exportPracticePlan({
    direction:'数据分析',major:'统计学',jobs:[job,{title:'无关职位',url:'https://example.com/other'}],
    plans,states,completed,notes:{空间制图:'步行路线图'},resources:{},
  });
  assert.equal(text.split(job.url).length,2);
  assert.match(text,/SQL · 需要学习/);
  assert.match(text,/空间制图 · 自选练习/);
  assert.match(text,/步行路线图/);
  assert.ok(text.includes('[已完成] '+skill('空间制图').steps[1]));
  assert.doesNotMatch(text,/undefined|无关职位|example.com\/other/);
});
