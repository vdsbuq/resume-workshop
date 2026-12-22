import test from 'node:test';
import assert from 'node:assert/strict';
import {compareClosing,deadlineInfo} from '../lib/job-deadlines';
import {prepareJob,type JobRecord} from '../lib/job-feed';

const at=Date.parse('2026-12-21T16:10:00Z');
const job=(deadline:JobRecord['deadline']):JobRecord=>({
  title:'',id:'',company:'',published:'',city:'',requirements:'',duties:'',url:'',collectedAt:'',deadline,
});

test('城市去掉空省份前缀，保留实际省份及原始数据',()=>{
  const raw={...job(null),city:'省-石家庄市'};
  assert.equal(prepareJob(raw).city,'石家庄市');
  assert.equal(raw.city,'省-石家庄市');
  assert.equal(prepareJob({...raw,city:'海南省-海口市'}).city,'海南省-海口市');
});

test('截止时间按北京时间计算，跨零点和跨年以自然日为准',()=>{
  assert.equal(deadlineInfo(job('2026-12-22'),at)?.relative,'今天截止');
  assert.equal(deadlineInfo(job('2026-12-23'),at)?.relative,'明天截止');
  assert.equal(deadlineInfo(job('2026-12-29'),at)?.relative,'7天后截止');
  assert.equal(deadlineInfo(job('2027-01-01'),Date.parse('2026-12-31T15:50:00Z'))?.relative,'明天截止');
  const time=Date.parse('2026-12-22T08:30:00Z');
  assert.equal(deadlineInfo(job(time),at)?.label,'2026/12/22 16:30');
  assert.equal(deadlineInfo(job(time),time+1)?.relative,'已截止');
});

test('两种数据格式一起排序，未公布日期和百年占位排在末尾',()=>{
  const next=Date.parse('2026-12-23T12:00:00Z');
  const jobs=[null,4899888000000,'2026-12-23',next,'2026-12-22'].map(job);
  assert.equal(deadlineInfo(jobs[1],at),null);
  assert.deepEqual(jobs.sort((a,b)=>compareClosing(a,b,at)).map(j=>j.deadline),
    ['2026-12-22',next,'2026-12-23',null,4899888000000]);
});
