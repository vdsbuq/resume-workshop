import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyDirection, directions, majorGroups, majorList, majorRelevance, majors, searchMajors, subjects, suggestedDirections} from '../lib/career-directions';
import {parseCareerDraft} from '../lib/career-storage';
import jobs from '../data/jobs.json';
test('product operations stays in operations, not product',()=>{assert.equal(classifyDirection('大模型Agent产品运营实习生'),'operations');assert.equal(classifyDirection('AI搜索产品实习生'),'product');});
test('each exposed direction has a real collected sample',()=>{for(const d of directions)assert.ok(jobs.jobs.some(j=>classifyDirection(j.title)===d.id),d.id);});
test('本科目录保留完整代码及交叉学科，旧版大类名称仍能恢复', () => {
  assert.equal(subjects.length, 13);
  assert.equal(majorGroups.filter(group => group.label.endsWith('类')).length, 92);
  assert.equal(majorList.length, 883);
  assert.equal(new Set(majorList.map(entry => entry.code)).size, 883);
  assert.equal(new Set(majorList.map(entry => entry.name)).size, 883);
  assert.equal(majorList.filter(entry => entry.subject === '交叉学科').length, 15);
  for (const item of majorList) {
    assert.match(item.code, /^\d{6,7}T?K?$/);
    assert.equal(searchMajors(item.name)[0].code, item.code);
  }
  for (const major of ['新闻传播','设计学']) {
    const draft = {version:1, step:0, company:'', jobId:'', material:'', states:{}, completed:{}, notes:{}, major};
    assert.equal(parseCareerDraft(draft).major, major);
    assert.ok(suggestedDirections(major).length);
  }
});
test('专业支持简称、类别、全角数字以及带后缀的长代码', () => {
  for (const [query, name] of [['计科','计算机科学与技术'],[' 信管 ','信息管理与信息系统'],['大数管','大数据管理与应用'],['０８０９１０ｔ','数据科学与大数据技术'],['GIS','地理信息科学']]) {
    assert.equal(searchMajors(query)[0]?.name, name);
  }
  assert.equal(searchMajors('0502107tk')[0].code,'0502107TK');
  assert.ok(searchMajors('护理学类').some(item=>item.name==='护理学'));
  assert.deepEqual(searchMajors('   '), []);
  assert.deepEqual(searchMajors('没有这个专业'), []);
});
test('不同专业的优先方向和岗位标题分类一致', () => {
  assert.equal(majorRelevance('护理学', '医药代表', '护理学专业优先'), 2);
  assert.equal(majorRelevance('护理学', '护理师', '本科'), 1);
  assert.equal(majorRelevance('护理学', '药学实习生', '本科'), 0);
  assert.equal(majorRelevance(majors[0], '护理师', '本科'), 0);
  assert.equal(classifyDirection('宠物护理实习生'), '');
  assert.equal(classifyDirection('护理实习生'), 'health');
  for (const [major,title] of [
    ['工程造价','工程造价助理'],['建筑学','建筑设计实习生'],['学前教育','教研实习生'],
    ['地理信息科学','GIS实习生'],['护理学','护理师'],['药学','医药代表实习生'],
    ['运动训练','体育赛事商务实习生'],['文物与博物馆学','博物馆指引岗'],
    ['食品科学与工程','食品研发实习生'],['酒店管理','酒店实习岗'],
    ['电气工程及其自动化','电气实习生'],['材料科学与工程','材料分析实习生'],
    ['环境科学','环保实习生'],['电子商务','电商实习生'],['游戏艺术设计','游戏策划实习生'],
    ['影视摄影与制作','视频剪辑实习生'],['会计学','财务实习生'],['人力资源管理','HR实习生'],
  ]) {
    assert.ok(majorList.some(item=>item.name===major),major);
    assert.equal(suggestedDirections(major)[0],classifyDirection(title),major);
  }
});
test('old drafts remain compatible and new selections validate',()=>{const old={version:1,step:0,company:'',jobId:'',material:'',states:{},completed:{},notes:{}};assert.deepEqual(parseCareerDraft(old),old);assert.equal(parseCareerDraft({...old,direction:'frontend',major:'软件工程'}).direction,'frontend');assert.throws(()=>parseCareerDraft({...old,direction:'invented'}));});
test('专业分组无重复，关联方向在岗位目录中存在并可随进度恢复', () => {
  const draft = {version:1, step:0, company:'', jobId:'', material:'', states:{}, completed:{}, notes:{}};
  const validDirections = new Set(directions.map(item => item.id));
  assert.equal(new Set(majors).size, majors.length);
  assert.deepEqual(suggestedDirections('未选择 / 跨专业探索'), []);
  assert.deepEqual(suggestedDirections('其他专业'), []);
  for (const group of majorGroups) {
    for (const major of group.majors) {
      assert.equal(parseCareerDraft({...draft, major}).major, major);
      const suggested = suggestedDirections(major);
      assert.ok(suggested.length > 0, major);
      assert.ok(suggested.every(direction => validDirections.has(direction)), major);
    }
  }
});
test('商务、行政、外语和新闻专业可找到相应方向', () => {
  for (const [major, role, direction] of [
    ['国际经济与贸易', '商务拓展实习生', 'sales'],
    ['秘书学', '办公室助理实习生', 'admin'],
    ['翻译', '日语本地化实习生', 'language'],
    ['新闻学', '新闻采编实习生', 'media'],
  ]) {
    assert.equal(classifyDirection(role), direction);
    assert.ok(suggestedDirections(major).includes(direction));
  }
});
