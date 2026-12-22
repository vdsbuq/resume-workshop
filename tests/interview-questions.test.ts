import assert from 'node:assert/strict';
import test from 'node:test';
import {interviewQuestions} from '../lib/interview-questions';

const job = {title:'数据分析实习生', requirements:'有沟通能力。熟悉SQL，能用Excel。', duties:'用Python处理数据。'};

test('题目和追问与岗位关联，优先展示有实际任务的个人经历',()=>{
  const material = '了解SQL。课程项目中负责用SQL统计周活跃人数。技能：Python';
  const q = interviewQuestions(job,material);
  assert.equal(q.length,4);
  assert.equal(q.find(item=>item.topic==='SQL')?.experience,'课程项目中负责用SQL统计周活跃人数');
  assert.equal(q.find(item=>item.topic==='Python')?.experience,'');
  for (const item of q) {
    assert.ok(item.question.endsWith('？') && item.followUp.endsWith('？'));
    if (item.source) assert.ok(job.requirements.includes(item.source) || job.duties.includes(item.source));
    if (item.experience) assert.ok(material.includes(item.experience));
  }
});

test('同一岗位修改个人经历不改变题号，重复技能只出一题',()=>{
  const original = interviewQuestions(job,'');
  const changed = interviewQuestions({...job, duties:job.duties+'还要使用SQL。'},'课程项目里用Python处理过报表。');
  assert.deepEqual(changed.map(q=>q.id),original.map(q=>q.id));
  assert.equal(new Set(changed.map(q=>q.id)).size,changed.length);
  assert.equal(changed.filter(q=>q.topic==='SQL').length,1);
});

test('没有命中技能时保留岗位和项目问题，不虚构工作经历或岗位要求',()=>{
  const basic = {title:'博物馆实习',requirements:'本科，3天/周'};
  const q = interviewQuestions(basic,'');
  assert.equal(q.length,3);
  assert.equal(q[0].source,basic.title);
  assert.equal(q.at(-1)?.id,'project');
  assert.ok(q.every(item=>!item.experience));
  const other = interviewQuestions({...basic,requirements:'负责视频剪辑'},'社团活动中负责海报设计。');
  assert.equal(other[0].topic,'视频剪辑');
  assert.ok(other.at(-1)?.experience.includes('海报设计'));
});

test('长段落摘录包含匹配的原词',()=>{
  const text = '简述'.repeat(120)+'使用Excel完成核对。';
  const excel = interviewQuestions({...job,requirements:text},text).find(q=>q.topic==='Excel')!;
  for(const part of [excel.source,excel.experience]){
    assert.ok(part.length<=100 && text.includes(part) && part.includes('Excel'));
  }
});
