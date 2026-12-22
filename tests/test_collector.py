import datetime,json,unittest,sys
from tempfile import TemporaryDirectory
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts import collect_jobs as m
class CollectorTests(unittest.TestCase):
 def test_discovery_filters_scope_and_deduplicates(self):
  valid={'name':'视觉设计实习生','postId':'24f9253e-9524-4d7a-87f8-ef31f9a3dd40'}
  rows=[valid,valid,{'name':'视觉设计工程师','postId':valid['postId']},{'name':'运营实习生','postId':'../../bad'}]
  self.assertEqual(m.discover_links('"listDetailData":'+json.dumps(rows)),['https://talent.baidu.com/jobs/detail/INTERN/'+valid['postId']])
 def test_discovery_rejects_missing_list(self):
  with self.assertRaises(ValueError):m.discover_links('<html>temporary error</html>')
 def test_closed_platform_status_overrides_future_deadline(self):
  job={'id':1,'jobName':'财务实习生','status':1,'deliverEnd':4824633600000,'createTime':1700000000000,'ext':json.dumps({'requirements':'会计','infos':'核对'})}
  page='__INITIAL_STATE__='+json.dumps({'store':{'jobDetail':{'detail':job,'jobCompany':{'companyName':'示例'}}}})
  self.assertEqual(m.parse(page,'https://www.nowcoder.com/jobs/detail/1')['availability'],'closed')
 def test_structured_parse(self):
  job={'name':'数据分析实习生','postId':'abc','serviceCondition':'掌握SQL','workContent':'统计分析'}
  result=m.parse('x "postInfo":'+json.dumps(job)+' ,"other":undefined','https://example.test')
  self.assertEqual(result['requirements'],'掌握SQL');self.assertEqual(result['company'],'百度')
 def test_reject_non_job(self):
  with self.assertRaises(ValueError):m.parse('<html>login</html>','url')
 def test_reject_unrelated(self):
  with self.assertRaises(ValueError):m.parse('"postInfo":'+json.dumps({'name':'宠物护理实习生'}),'url')
class RefreshTests(unittest.TestCase):
 def test_partial_run_is_not_a_job_failure(self):
  self.assertEqual(m.result_status(87,100,[{}]*13),'partial')
  self.assertEqual(m.result_status(100,100,[]),'ok')
  self.assertEqual(m.result_status(100,100,[{'url':'list'}]),'partial')
  self.assertEqual(m.result_status(0,0,[]),'failed')
  self.assertEqual(m.result_status(49,100,[{}]*51),'failed')
 def test_queue_reserves_space_for_oldest_records(self):
  records={url:{'lastAttemptAt':'2026'} for url in m.SEEDS}
  records.update({str(index):{'lastAttemptAt':str(1000+index)} for index in range(150)})
  new=['job'+str(index) for index in range(40)]
  urls=m.collect_queue(records,new+new,False)
  self.assertEqual(len(set(urls)),100)
  self.assertEqual(urls[:16],new[:16])
  self.assertEqual(urls[16:],[str(index) for index in range(84)])
 def test_queue_rotates_archived_jobs_without_displacing_active_records(self):
  records = {f'closed{i}':{'availability':'closed','lastAttemptAt':f'2000-{i:02}'} for i in range(25)}
  records.update({f'active{i}':{'lastAttemptAt':f'2026-{i:03}'} for i in reversed(range(140))})
  found = [f'new{i}' for i in range(100)]
  for expand, new_count, active_count, history_count in [(False,16,76,8),(True,80,18,2)]:
   urls=m.collect_queue(records,found,expand)
   self.assertEqual(len(set(urls)),100)
   self.assertEqual(urls[:new_count],found[:new_count])
   self.assertEqual([s for s in urls if s.startswith('active')],[f'active{i}' for i in range(active_count)])
   self.assertEqual([s for s in urls if s.startswith('closed')],[f'closed{i}' for i in range(history_count)])
  for url in m.collect_queue(records,found,False):
   if url in records:records[url]['lastAttemptAt']='2099'
  again=m.collect_queue(records,found,False)
  self.assertIn('closed8',again)
  self.assertNotIn('closed0',again)
  self.assertEqual(len(records),165)
 def test_queue_keeps_deadlines_and_temporary_failures_in_sync_with_directory(self):
  now=datetime.datetime.fromisoformat('2026-12-20T16:00:00+00:00')
  for job in [
   {'availability':'closed'}, {'availability':'unavailable'}, {'deadline':'2026-12-20'},
   {'deadline':now.timestamp()*1000-1},
   {'syncStatus':'failed','lastVerifiedAt':(now-datetime.timedelta(days=7,seconds=1)).isoformat()},
   {'syncStatus':'failed','collectedAt':'2026-11-12T12:00:00+00:00'},
  ]:
   self.assertTrue(m.historical_job(job,now),job)
  for job in [
   {'deadline':'2026-12-21'}, {'deadline':now.timestamp()*1000}, {'deadline':'not listed'},
   {'syncStatus':'failed','lastVerifiedAt':(now-datetime.timedelta(days=7)).isoformat()},
   {'syncStatus':'ok','lastVerifiedAt':'2026-11-12T12:00:00+00:00'}, {},
  ]:
   self.assertFalse(m.historical_job(job,now),job)
 def test_small_active_pool_limits_archived_requests_and_startup_keeps_seeds(self):
  records={str(i):{'availability':'closed'} for i in range(100)}
  self.assertEqual(len(m.collect_queue(records,[],False)),10)
  self.assertEqual(m.collect_queue({},[m.SEED,m.SEED],False),list(dict.fromkeys(m.SEEDS)))
 def test_explicit_urls_bypass_queue_even_for_closed_jobs(self):
  with TemporaryDirectory() as tmp, patch.object(m,'ROOT',Path(tmp)), patch.object(m.time,'sleep'), \
       patch.object(m,'collect_queue',side_effect=AssertionError('Unexpected queue')), \
       patch.object(m,'fetch_allowed',return_value='html') as fetch, \
       patch.object(m,'parse',return_value={'id':'a','title':'数据分析实习生','availability':'listed','url':m.SEED}), \
       patch.object(sys,'argv',['collector','--url',m.SEED,'--url',m.SEED]), patch.object(m,'report'):
   path=Path(tmp)/'data/jobs.json'
   path.parent.mkdir()
   path.write_text(json.dumps({'jobs':[{'id':'a','url':m.SEED,'availability':'closed'}]}),encoding='utf8')
   m.main()
   fetch.assert_called_once_with(m.SEED,{})
   self.assertEqual(json.loads(path.read_text(encoding='utf8'))['jobs'][0]['availability'],'listed')
 def test_transient_timeout_retries_but_404_does_not(self):
  with patch.object(m.time,'sleep'),patch.object(m,'fetch_once',side_effect=[TimeoutError(),'page']) as fetch_once:
   self.assertEqual(m.fetch('example'),'page')
   self.assertEqual(fetch_once.call_count,2)
  with patch.object(m,'fetch_once',side_effect=m.urllib.error.HTTPError('example',404,'gone',None,None)) as fetch_once:
   with self.assertRaises(m.urllib.error.HTTPError):m.fetch('example')
   self.assertEqual(fetch_once.call_count,1)
 def test_unchanged_content_preserves_change_time(self):
  j={'title':'数据分析实习','company':'甲','city':'北京','requirements':'SQL','duties':'分析','availability':'listed'}
  first=m.reconcile(None,j,'t1');again=m.reconcile(first,j,'t2');self.assertEqual(again['contentChangedAt'],'t1');self.assertEqual(again['lastVerifiedAt'],'t2')
 def test_changed_content_updates_change_time(self):
  first=m.reconcile(None,{'requirements':'SQL'},'t1');self.assertEqual(m.reconcile(first,{'requirements':'Python'},'t2')['contentChangedAt'],'t2')
 def test_network_failure_retains_evidence_and_verification(self):
  old={'requirements':'SQL','lastVerifiedAt':'t1','availability':'listed'};v=m.failed(old,'t2','timeout');self.assertEqual(v['requirements'],'SQL');self.assertEqual(v['lastVerifiedAt'],'t1');self.assertEqual(v['availability'],'listed');self.assertEqual(v['syncStatus'],'failed')
 def test_missing_source_is_not_network_failure(self):
  self.assertEqual(m.failed({'availability':'listed'},'t2','404',True)['availability'],'unavailable')

if __name__=='__main__':unittest.main()
