import test from 'node:test';
import assert from 'node:assert/strict';
import {directions} from '../lib/career-directions';
import {recommendedProjects} from '../lib/project-recommendations';
import {parseCareerDraft} from '../lib/career-storage';
import {requirementEvidence} from '../lib/career';
test('all supported directions have at least two distinct actionable projects',()=>{for(const d of directions){const p=recommendedProjects(d.id);assert.ok(p.length>=2,d.id);assert.equal(new Set(p.map(x=>x.name)).size,p.length);for(const x of p){assert.ok(x.steps.length>=3);assert.ok(x.deliverables);}}});
test('saved project and results roundtrip in existing backup format',()=>{const draft={version:1,step:0,company:'',jobId:'',material:'',states:{},completed:{'project:法律检索':true,'法律检索:0':true},notes:{'法律检索':'我的学习记录'}};assert.deepEqual(parseCareerDraft(JSON.parse(JSON.stringify(draft))),draft);});
test('新方向的项目可匹配具体岗位要求，保留原文依据', () => {
  for (const [direction, skill, sentence] of [
    ['sales', '客户跟进', '能够独立跟进客户需求'],
    ['sales', '商务报价', '能编制产品报价单'],
    ['admin', '行政与档案管理', '负责会议纪要和资料归档'],
    ['language', '翻译与本地化', '有游戏本地化经验优先'],
    ['language', '文字校对', '负责双语稿件审校'],
    ['media', '新闻采编', '能独立采访并撰稿'],
  ]) {
    const project = recommendedProjects(direction).find(item => item.name === skill);
    assert.ok(project, skill);
    assert.deepEqual(requirementEvidence('每周到岗三天。' + sentence, project.pattern), [sentence]);
  }
});
test('专业偏好和无关的工作内容不算作岗位技能', () => {
  for (const [direction, sentence] of [
    ['sales', '整理销售数据并制作图表'],
    ['admin', '行政管理专业优先，测试问题及时归档记录'],
    ['media', '新闻传播、市场营销等专业优先'],
  ]) {
    assert.equal(recommendedProjects(direction).some(project => project.pattern.test(sentence)), false);
  }
});
