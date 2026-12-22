import test from 'node:test';
import assert from 'node:assert/strict';
import {groupVacancies,demandReport,demandCsv,percent} from '../lib/skill-demand';
import {matchesSearch, type JobRecord} from '../lib/job-feed';
import {parseCareerDraft} from '../lib/career-storage';
import {directionLabel} from '../lib/career-directions';

function job(id:string,requirements:string,title='数据分析实习'):JobRecord {
  return {id,company:'甲公司',title,requirements,city:'北京',duties:'',published:'',collectedAt:'',url:'https://www.nowcoder.com/'};
}

test('按岗位去重计数，保留未命中岗位作为分母，历史记录不参与',()=>{
  const sql=job('a','熟练SQL。会SQL。SQL');
  const groups=groupVacancies([sql,sql,job('b','SQL'),job('c','本科'),
    {...job('closed','SQL'),availability:'closed'},
    {...job('expired','SQL'),deadline:'2001-01-01'},
    job('d','Excel','产品实习生')]);
  const result=demandReport(groups,'data','product');
  assert.equal(groups.get('all')?.length,4);
  assert.deepEqual(result.cohorts.map(c=>c.size),[3,1]);
  const [first,second]=result.rows;
  assert.equal(first.name,'SQL');
  assert.equal(first.values[0].companies,1);
  assert.equal(first.values[0].postings[0].text,'熟练SQL');
  assert.equal(percent(first.values[0].share),'66.7%');
  assert.equal(percent(first.values[1].share),'0%');
  assert.equal(second.name,'Excel');
  assert.equal(percent(second.values[1].share),'100%');
  const csv=demandCsv(result);
  assert.match(csv,/数据分析实习,3,SQL,2,1,66.7%/);
  assert.match(csv,/产品实习,1,Excel,1,1,100%/);
  assert.ok(!csv.includes('甲公司'));
  assert.ok(demandCsv(result,'=a,"b"','2026-12-20').includes(`"'=a,""b""","2026-12-20"`));
});

test('默认不使用核查失败的旧要求，手动加入时仍然排除过期记录',()=>{
  const pending={...job('pending','SQL'),syncStatus:'failed',lastVerifiedAt:new Date().toISOString()};
  const jobs=[job('verified','Excel'),pending,{...pending,id:'outdated',lastVerifiedAt:'2000-01-01'}];
  const fresh=demandReport(groupVacancies(jobs),'data','');
  assert.equal(fresh.cohorts[0].size,1);
  assert.deepEqual(fresh.rows.map(row=>row.name),['Excel']);
  const withPending=demandReport(groupVacancies(jobs,true),'data','');
  assert.equal(withPending.cohorts[0].size,2);
  assert.equal(withPending.rows.find(row=>row.name==='SQL')?.values[0].share,0.5);
});

test('空方向与零提及可区分，未知方向不会被标记为数据分析',()=>{
  const groups=groupVacancies([job('a','SQL','专题助理')]);
  const report=demandReport(groups,'data','other');
  assert.equal(percent(report.rows[0].values[0].share),'—');
  assert.equal(directionLabel(''),'其他岗位');
  assert.equal(demandReport(groups,'all','all').cohorts.length,1);
  assert.equal(demandReport(groupVacancies([]),'all','').rows.length,0);
});

test('技能和城市可以同时检索，避免英文单词片段造成误判',()=>{
  assert.ok(matchesSearch(job('a','熟练SQL与数据透视表'),'北京 sql excel'));
  assert.ok(matchesSearch(job('a','Figma使用经验'),'北京 figma'));
  assert.ok(!matchesSearch(job('b','熟练NoSQL'),'sql'));
  assert.ok(!matchesSearch(job('a','熟练SQL'),'上海 sql'));
  const groups=groupVacancies([job('c','Microsoft Office required, through teamwork。设计实验。')]);
  const names=demandReport(groups,'all','').rows.map(r=>r.name);
  for(const name of ['视觉与交互设计','机械与控制','招聘与人才管理'])assert.ok(!names.includes(name));
});

test('自选项目和步骤超过100项仍可恢复，同时保留检索条件',()=>{
  const draft={version:1,step:2,search:'武汉 SQL',showClosed:true,company:'',jobId:'',material:'',notes:{},states:{},
    completed:Object.fromEntries(Array.from({length:160},(_,i)=>['step:'+i,true]))};
  assert.deepEqual(parseCareerDraft(draft),draft);
  for(const bad of [{search:123},{showClosed:1},{states:{SQL:['需要学习']}},{major:['设计学']}])
    assert.throws(()=>parseCareerDraft({...draft,...bad}));
});

test('复核历史统计时，按指定时点计算北京时间截止日和核查期限', () => {
  const at = Date.parse('2026-12-22T15:59:59.999Z');
  const due = { ...job('due','SQL'), deadline:'2026-12-22' };
  const pending = { ...job('pending','Excel'), syncStatus:'failed',
    lastVerifiedAt: new Date(at - 7 * 86400000).toISOString() };
  const sample = [due, pending];
  assert.equal(groupVacancies(sample, false, at).get('all')?.length, 1);
  assert.equal(groupVacancies(sample, true, at).get('all')?.length, 2);
  assert.equal(groupVacancies(sample, true, at + 1).get('all')?.length, 0);
});
