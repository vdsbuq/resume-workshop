import test from 'node:test';
import assert from 'node:assert/strict';
import {createSheet,exportSheet,parseSheets,saveSheet} from '../lib/interview-records';
import {parseCareerDraft} from '../lib/career-storage';
import {parseJobFeed,recoverRequirements} from '../lib/job-feed';
import feed from '../data/jobs.json';

const job={id:'one',title:'数据分析',company:'示例',requirements:'熟悉SQL，能独立使用Excel。'};
const draft={version:1,step:5,company:'',jobId:'',material:'',states:{},completed:{},notes:{}};

test('面试题按岗位保存，修改一份回答不影响其他岗位，备份保留原文和题目',()=>{
  const initial=createSheet(job,'我用SQL统计每周的订单。');
  const other=createSheet({...job,id:'two'},'');
  const updated={...initial,questions:initial.questions.map(q=>({...q,answer:'我的回答 '+q.id}))};
  const sheets=saveSheet([other,initial],updated);
  assert.deepEqual(sheets,[other,updated]);
  assert.equal(other.questions[0].answer,'');
  const restored=parseCareerDraft(JSON.parse(JSON.stringify({...draft,interviews:sheets})));
  assert.deepEqual(restored.interviews,sheets);
  const output=exportSheet(restored.interviews![1]);
  for (const text of ['示例','数据分析','熟悉SQL','统计每周的订单','我的回答 sql',initial.questions[0].followUp]) assert.ok(output.includes(text));
});

test('拒绝损坏、超长及同岗位同题重复的备份，忽略额外字段',()=>{
  assert.throws(()=>parseCareerDraft({...draft,detailTab:5}));
  assert.equal(parseCareerDraft({...draft,detailTab:4}).detailTab,4);
  const sheet=createSheet(job,'');
  const first=sheet.questions[0];
  for(const invalid of [null,[sheet,sheet],[{...sheet,questions:[]}],[{...sheet,questions:[first,first]}],
    [{...sheet,questions:[{...first,answer:'文'.repeat(2001)}]}],[{...sheet,jobId:123}]]){
    assert.throws(()=>parseCareerDraft({...draft,interviews:invalid}));
  }
  assert.deepEqual(parseSheets([{...sheet,unknown:'忽略'}]),[sheet]);
});

test('岗位库每个岗位都能生成可保存的面试练习，支持旧的投递记录',()=>{
  const sheets=parseJobFeed(feed).jobs.map(item=>createSheet(recoverRequirements(item),''));
  assert.deepEqual(parseSheets(sheets),sheets);
  assert.ok(sheets.every(sheet=>sheet.questions.length>=3 && sheet.questions.length<=4));
  const empty=createSheet({...job,requirements:''},'');
  assert.equal(empty.questions.length,3);
});
