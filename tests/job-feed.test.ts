import test from 'node:test';import assert from 'node:assert/strict';import {parseJobFeed,usableJob} from '../lib/job-feed';import feed from '../data/jobs.json';
test('feed validates real sources and closed jobs excluded',()=>{assert.ok(parseJobFeed(feed).jobs.length>=15);assert.equal(usableJob({...feed.jobs[0],availability:'closed'}),false);});
test('feed rejects invalid URL and duplicate IDs',()=>{assert.throws(()=>parseJobFeed({...feed,jobs:[{...feed.jobs[0],url:'javascript:alert(1)'}]}));assert.throws(()=>parseJobFeed({...feed,jobs:[feed.jobs[0],feed.jobs[0]]}));});
import {deadlineTime,matchesSearch,verificationOverdue} from '../lib/job-feed';
test('来源截止日期按北京时间计算，连续未核实的记录可在历史中查看',()=>{
 const job={...feed.jobs[0],availability:'listed',deadline:'2099-12-12',syncStatus:'failed'};
 assert.equal(deadlineTime(job),Date.parse('2099-12-12T15:59:59.999Z'));
 assert.ok(usableJob({...job,lastVerifiedAt:new Date().toISOString()}));
 assert.ok(verificationOverdue({...job,lastVerifiedAt:'2000-01-01'}));
 assert.ok(!usableJob({...job,lastVerifiedAt:'2000-01-01'}));
 assert.ok(!usableJob({...job,deadline:'2000-01-01',syncStatus:'ok'}));
});
test('搜索允许混合岗位、公司与城市关键字',()=>{
 const job={...feed.jobs[0],title:'HR 实习',city:'深圳',company:'示例'};
 assert.equal(matchesSearch(job,' hr  深圳 示例 '),true);
 assert.equal(matchesSearch(job,'广州 HR'),false);
});
