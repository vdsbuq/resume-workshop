"""Bounded public recruitment collector. No cookies, login, or CAPTCHA bypass."""
import os
import urllib.parse
if __package__:
 from . import shixiseng
else:
 import shixiseng
import hashlib
import argparse,datetime,json,pathlib,re,sqlite3,time,urllib.request,urllib.robotparser,urllib.error
ROOT=pathlib.Path(__file__).resolve().parents[1]
SEED='https://talent.baidu.com/jobs/detail/INTERN/5904f901-4ea7-4b1b-80c0-662a835eb090'
SEEDS=[SEED,'https://talent.baidu.com/jobs/detail/INTERN/9fda9a23-dfce-4230-bbad-6dffe04b4e2e','https://talent.baidu.com/jobs/detail/INTERN/a361b79c-86e5-4295-8bdd-a1f9c9988a5d']
SEEDS += ['https://www.nowcoder.com/jobs/detail/395542','https://www.nowcoder.com/jobs/detail/97627']
SEEDS += ['https://talent.baidu.com/jobs/detail/INTERN/'+i for i in ['139e3bea-1454-4991-88b4-6e8e14958db9','02c27a56-1bf6-42fd-b7cf-3156b2850728','c5e698fd-dab6-4242-a570-03657c21ffb6','9ed5cd68-582b-4a4f-b612-3250a3a62735','ac9bfc68-f403-42e4-803d-13ad690293b8']]
DIRECTIONS=json.loads((ROOT/'data/career-directions.json').read_text(encoding='utf-8-sig'))
def direction(title):
 return next((d['id'] for d in DIRECTIONS if any(k in title for k in d['keywords'])
              and not any(k in title for k in d.get('exclude', []))), None)
SEEDS += ['https://www.nowcoder.com/jobs/detail/'+i for i in ['219048','437814','474247','25274','285187']]
SEEDS += ['https://www.nowcoder.com/jobs/detail/'+i for i in ['464857','419435','458978','453161','462580','371953','210972','185370','439650','446230','439552','439426','470297','364026','447190','169956','429159','469447','461663']]
SEEDS += ['https://talent.baidu.com/jobs/detail/INTERN/'+i for i in ['24f9253e-9524-4d7a-87f8-ef31f9a3dd40', 'e2d04cbc-08d4-4dd0-9fc1-803bb10ef55d', '076e4cd6-d07f-40ac-882f-93dfddd84d91', '0ad545f8-07df-42f1-9a10-28e79d5dc407', '88eaf53d-b89d-4b9a-96c6-6b22791474ac', '48b3b420-6001-4950-89ae-161cbb03c8ae', 'f4aa7aac-3d94-43b6-9762-ced2340391af', '0016a3f3-f5d4-4930-b23b-a58b5dc093a8', '86ea29ad-f00f-4688-a003-4acb0c0778e3', '3f99034a-0491-4303-911b-6a742d64d400', '1eed2d7d-f373-4585-8646-f8e964aee3b1', 'ac539eb3-99f6-4b5d-88cc-23fecd9fca92', 'c351df3e-6f13-49d5-9252-8adaeff4a7be', '11e8fdcb-1120-48d8-b32b-bf656a74c11f', '3c4c99ac-e48d-4012-9ee2-c2f4e2b031a1', 'ee085594-48e5-4028-8345-c4033cbe439d', '866c315d-59b1-4664-a85c-c5f78ed979cd', '5814ff27-373f-4c3e-be0f-052ec8b79454']]
UA='ResumeWorkshopResearch/0.1'
DISCOVERY_URL='https://talent.baidu.com/jobs/list?recruitType=INTERN'

def discover_links(page):
 marker='"listDetailData":'
 if marker not in page:raise ValueError('Missing internship list')
 jobs,_=json.JSONDecoder().raw_decode(page.split(marker,1)[1])
 return list(dict.fromkeys('https://talent.baidu.com/jobs/detail/INTERN/'+j['postId'] for j in jobs if '实习' in j.get('name','') and direction(j['name']) and re.fullmatch(r'[a-f0-9-]{36}',j.get('postId',''))))[:10]
def fetch_once(url):
 req=urllib.request.Request(url,headers={'User-Agent':UA})
 with urllib.request.urlopen(req,timeout=9) as r:
  if urllib.parse.urlparse(r.url).hostname != urllib.parse.urlparse(url).hostname:raise ValueError('Unexpected redirect')
  b=r.read(2000001)
  if len(b)>2000000:raise ValueError('Response too large')
  return b.decode('utf-8')
def fetch(url):
 try:
  return fetch_once(url)
 except urllib.error.HTTPError as error:
  if error.code not in (502,503,504):raise
 except (TimeoutError,ConnectionError,urllib.error.URLError):
  pass
 time.sleep(2)
 return fetch_once(url)
def parse(page,url):
 if urllib.parse.urlparse(url).hostname=='www.shixiseng.com':
  return shixiseng.parse(page,url)
 if urllib.parse.urlparse(url).hostname=='www.nowcoder.com':
  marker='__INITIAL_STATE__='
  if marker not in page:raise ValueError('Missing recruitment data')
  state,_=json.JSONDecoder().raw_decode(page.split(marker,1)[1]);detail=state['store']['jobDetail'];j=detail['detail'];ext=json.loads(j['ext'])
  if '实习' not in j['jobName'] or not direction(j['jobName']):raise ValueError('Outside selected job scope')
  return dict(id='nowcoder-'+str(j['id']),title=j['jobName'],company=detail['jobCompany']['companyName'],city='、'.join(j.get('jobCityList',[])),published=datetime.datetime.fromtimestamp(j['createTime']/1000,datetime.timezone.utc).strftime('%Y-%m-%d'),requirements=ext['requirements'],duties=ext['infos'],url=url,collectedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),source='牛客招聘平台',deadline=j.get('deliverEnd'),sourceStatus=j.get('status'),availability='closed' if (j.get('status')==1 or isinstance(j.get('deliverEnd'),(int,float)) and 1000000000000<j['deliverEnd']<datetime.datetime.now(datetime.timezone.utc).timestamp()*1000) else 'listed')

 marker='"postInfo":';start=page.find(marker)
 if start<0:raise ValueError('No structured vacancy found')
 job,_=json.JSONDecoder().raw_decode(page[start+len(marker):])
 if '实习' not in job['name'] or not direction(job['name']):raise ValueError('Outside selected job scope')
 return dict(id=job['postId'],title=job['name'],company='百度',city=job.get('workPlace',''),published=job.get('publishDate',''),requirements=job['serviceCondition'],duties=job['workContent'],url=url,collectedAt=datetime.datetime.now(datetime.timezone.utc).isoformat(),source='百度招聘官网',availability='closed' if re.search(r'"isValid"\s*:\s*false',page) else 'listed')
def reconcile(previous, fresh, now):
 fresh=dict(fresh)
 content={k:fresh.get(k) for k in ['title','company','city','requirements','duties','availability']}
 digest=hashlib.sha256(json.dumps(content,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
 fresh.update(contentHash=digest,lastAttemptAt=now,lastVerifiedAt=now,syncStatus='ok',contentChangedAt=now if not previous or previous.get('contentHash')!=digest else previous.get('contentChangedAt',now))
 if previous:
  changes=list(previous.get('changes',[]))
  for field,label in [('title','职位名称'),('city','工作地点'),('requirements','任职要求'),('duties','岗位职责'),('availability','招聘状态')]:
   before,after=str(previous.get(field) or ''),str(fresh.get(field) or '')
   if before!=after:
    # Keep the changed passage in long descriptions, rather than identical introductions.
    offset=next((i for i,(a,b) in enumerate(zip(before,after)) if a!=b),min(len(before),len(after)))
    start=max(0,offset-24)
    changes.append(dict(at=now,label=label,before=before[start:offset+180] or '（空）',after=after[start:offset+180] or '（空）'))
  if changes:fresh['changes']=changes[-8:]
 return fresh

def failed(previous, now, error, missing=False):
 record=dict(previous)
 record.update(lastAttemptAt=now,syncStatus='missing' if missing else 'failed',syncError=error)
 if missing:
  if previous.get('availability')!='unavailable':
   record['changes']=(previous.get('changes',[])+[dict(at=now,label='招聘状态',before=str(previous.get('availability','')),after='unavailable')])[-8:]
  record['availability']='unavailable'
 return record

SEARCHES = ['销售', '行政', '翻译', '新闻', '财务', '法务', '供应链', '机械',
            '嵌入式', '后端', '市场', '设计', '编辑', '审计', '物流', '数据分析',
            '人力资源', '用户研究', '前端', '算法', '商务拓展', '自动化', '本地化', '测试',
            '教研', '医药', '建筑设计', '工程造价', '电气', '新能源', '食品', '农业',
            '材料分析', '化学', '视频剪辑', '体育赛事', '酒店', '电商', '游戏策划', '助教',
            '环保', 'GIS', '博物馆', '药学']
DETAIL_URL = re.compile(r'https://(?:talent\.baidu\.com/jobs/detail/INTERN/[a-f0-9-]{36}|www\.nowcoder\.com/jobs/detail/[0-9]+|www\.shixiseng\.com/intern/inn_[a-z0-9]+)')

def timestamp():
 return datetime.datetime.now(datetime.timezone.utc).isoformat()

def result_status(success, attempted, errors):
 if not attempted or 2 * success < attempted:
  return 'failed'
 return 'partial' if errors else 'ok'

def historical_job(job, now):
 # Match the directory's eligibility rules, including Beijing's end of day.
 if job.get('availability') in ('closed', 'unavailable'):
  return True
 deadline = job.get('deadline')
 if isinstance(deadline, (int, float)) and 1e12 < deadline < now.timestamp() * 1000:
  return True
 if isinstance(deadline, str) and re.fullmatch(r'\d{4}-\d\d-\d\d', deadline):
  try:
   if datetime.date.fromisoformat(deadline) < now.astimezone(shixiseng.CHINA_TIME).date():
    return True
  except ValueError:
   pass
 if job.get('syncStatus') == 'failed':
  try:
   verified = datetime.datetime.fromisoformat(job.get('lastVerifiedAt') or job.get('collectedAt'))
   return now - verified > datetime.timedelta(days=7)
  except (ValueError, TypeError):
   pass
 return False

def collect_queue(records, found, expand, *, now=None):
 now = now or datetime.datetime.now(datetime.timezone.utc)
 budget = 80 if expand else 16
 new = list(dict.fromkeys(url for url in found if url not in records))[:budget]
 active, history = [], []
 for url in sorted(records, key=lambda url: records[url].get('lastAttemptAt') or ''):
  target = history if historical_job(records[url], now) else active
  target.append(url)
 if not records:
  active = [url for url in dict.fromkeys(SEEDS) if url not in new]
 # Reserve one in ten rechecks for old postings which may reopen. Interleave
 # them so a slow source hitting the time limit cannot starve the whole group.
 remaining = 100 - len(new)
 queue = active[:remaining]
 for i, url in enumerate(history[:remaining // 10]):
  queue.insert(10 * i + 9, url)
 return new + queue[:remaining]

def fetch_allowed(url, policies):
 host = urllib.parse.urlparse(url).hostname
 if host not in policies:
  policy = urllib.robotparser.RobotFileParser()
  try:
   try:
    policy.parse(fetch('https://' + host + '/robots.txt').splitlines())
   except urllib.error.HTTPError as error:
    if error.code != 404:
     raise
    policy.parse([])
   policies[host] = policy
  except (OSError, ValueError) as error:
   policies[host] = str(error)
 policy = policies[host]
 if isinstance(policy, str):
  raise ValueError('robots check failed: ' + policy)
 if not policy.can_fetch(UA, url):
  raise ValueError('robots.txt disallows collection')
 return fetch(url)

def report(payload):
 status = payload['status']
 summary = (f"Recruitment refresh [{status}] — {payload['successfulCount']}/{payload['attemptedCount']} "
            f"detail pages checked, {payload['addedCount']} added, {len(payload['errors'])} errors.")
 print(summary, flush=True)
 if os.environ.get('GITHUB_ACTIONS') and status != 'ok':
  print(('::warning::' if status == 'partial' else '::error::') + summary)
 if os.environ.get('GITHUB_STEP_SUMMARY'):
  with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as output:
   print(summary, file=output)
   for host, stats in payload['sources'].items():
    print(f"- {host}: {stats['successful']}/{stats['attempted']} details, {stats['discoveryErrors']} list errors", file=output)

def main():
 parser = argparse.ArgumentParser()
 group = parser.add_mutually_exclusive_group()
 group.add_argument('--url',action='append')
 group.add_argument('--expand',action='store_true',help='Search all directions once, within the same 100 detail limit')
 args = parser.parse_args()
 path = ROOT / 'data/jobs.json'
 old = json.loads(path.read_text(encoding='utf-8-sig')) if path.exists() else {'jobs':[]}
 records = {job['url']:job for job in old['jobs']}
 if args.url and len(args.url)>100:
  raise SystemExit('At most 100 pages per run')
 for url in list(records) + (args.url or []):
  if not DETAIL_URL.fullmatch(url):
   raise SystemExit('Unsupported recruitment URL')
 policies, sources, errors, found = {}, {}, [], []
 limit = time.monotonic() + 980
 cursor = old.get('searchCursor', 0)
 def stats(url):
  return sources.setdefault(urllib.parse.urlparse(url).hostname, dict(attempted=0, successful=0, discoveryErrors=0))
 def log_error(url, error):
  errors.append(dict(url=url,error=str(error),attemptedAt=timestamp()))
  print('Failed:',url,str(error),flush=True)
 if args.url:
  urls = list(dict.fromkeys(args.url))
 else:
  keywords = (SEARCHES * 2)[cursor:cursor + (len(SEARCHES) if args.expand else 4)]
  cursor = (cursor + len(keywords)) % len(SEARCHES)
  for address in [DISCOVERY_URL] + [shixiseng.search_url(word) for word in keywords]:
   if time.monotonic() > limit:
    break
   try:
    page = fetch_allowed(address, policies)
    links = discover_links(page) if address == DISCOVERY_URL else shixiseng.discover_links(page)
    fresh = [url for url in links if DETAIL_URL.fullmatch(url) and url not in records and url not in found]
    found.extend(fresh[:4 if args.expand else 3])
    print('Discovered',len(fresh),'new candidates:',address,flush=True)
   except (OSError,ValueError,KeyError,TypeError,IndexError) as error:
    stats(address)['discoveryErrors'] += 1
    log_error(address, error)
   time.sleep(2)
  urls = collect_queue(records, found, args.expand)
 added = success = attempted = skipped = 0
 ids = {job['id']:url for url,job in records.items()}
 for url in urls:
  if time.monotonic() > limit:
   log_error(url, 'Run time budget reached')
   break
  attempted += 1
  source = stats(url)
  source['attempted'] += 1
  try:
   job = parse(fetch_allowed(url,policies),url)
   if ids.get(job['id'],url) != url or (url in records and records[url]['id'] != job['id']):
    raise ValueError('Job identifier changed')
   if url in records or (direction(job['title']) and job['availability']=='listed'):
    if url not in records:
     if len(records)>=1000:
      raise ValueError('Job archive full')
     added += 1
    records[url] = reconcile(records.get(url),job,timestamp())
    ids[job['id']] = url
    print('Verified:',job['title'],flush=True)
   else:
    skipped += 1
    print('Skipped closed or unrelated job:',job['title'],flush=True)
   success += 1
   source['successful'] += 1
  except (OSError,ValueError,KeyError,TypeError,IndexError) as error:
   log_error(url,error)
   missing = isinstance(error,urllib.error.HTTPError) and error.code in [404,410]
   if url in records:
    records[url] = failed(records[url],timestamp(),str(error),missing)
  time.sleep(2)
 now = timestamp()
 status = result_status(success,attempted,errors)
 if success == skipped or (attempted < len(urls) and attempted < len(urls)//2):
  status = 'failed'
 payload = dict(generatedAt=now,lastRunAt=now,intervalHours=6,status=status,
                searchCursor=cursor,attemptedCount=attempted,successfulCount=success,addedCount=added,skippedCount=skipped,
                sources=sources,jobs=sorted(records.values(),key=lambda job:job['id']),errors=errors)
 report(payload)
 if status == 'failed':
  raise SystemExit(1)
 tmp = path.with_suffix('.tmp')
 tmp.write_text(json.dumps(payload,ensure_ascii=False,indent=2),encoding='utf-8')
 tmp.replace(path)
 with sqlite3.connect(ROOT/'data/jobs.sqlite') as db:
  db.execute('CREATE TABLE IF NOT EXISTS jobs (id TEXT PRIMARY KEY, payload TEXT NOT NULL)')
  db.executemany('INSERT OR REPLACE INTO jobs VALUES (?,?)',[(job['id'],json.dumps(job,ensure_ascii=False)) for job in records.values()])
 db.close()

if __name__=='__main__':
 main()
