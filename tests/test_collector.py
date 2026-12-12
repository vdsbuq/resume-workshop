import json,unittest,sys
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
if __name__=='__main__':unittest.main()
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
