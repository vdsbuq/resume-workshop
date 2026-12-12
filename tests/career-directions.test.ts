import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyDirection, directions, majorGroups, majors, suggestedDirections} from '../lib/career-directions';
import {parseCareerDraft} from '../lib/career-storage';
import jobs from '../data/jobs.json';
test('product operations stays in operations, not product',()=>{assert.equal(classifyDirection('大模型Agent产品运营实习生'),'operations');assert.equal(classifyDirection('AI搜索产品实习生'),'product');});
test('each exposed direction has a real collected sample',()=>{for(const d of directions)assert.ok(jobs.jobs.some(j=>classifyDirection(j.title)===d.id),d.id);});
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
