import {useState, type ReactNode} from 'react';
import {Bookmark, ChevronDown, Search, X} from 'lucide-react';
import {directions, suggestedDirections, classifyDirection, directionLabel, majorRelevance} from '@/lib/career-directions';
import MajorPicker from './major-picker';
import {sourceDate, usableJob, verificationOverdue, type JobRecord, type JobFeed} from '@/lib/job-feed';
import {ScheduleFinder} from './preparation-tools';
import {compareClosing,deadlineInfo} from '@/lib/job-deadlines';

const names: Record<string,string> = {
  'talent.baidu.com':'百度招聘', 'www.nowcoder.com':'牛客', 'www.shixiseng.com':'实习僧',
};
const chinaTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone:'Asia/Shanghai', month:'numeric', day:'numeric', hour:'2-digit', minute:'2-digit', hourCycle:'h23',
});

type Props = {
  data: JobFeed;
  results: JobRecord[];
  pool: JobRecord[];
  major: string;
  direction: string;
  company: string;
  search: string;
  history: boolean;
  favorites: string[];
  message: string;
  refreshing: boolean;
  refresh: () => void;
  onMajor: (value:string) => void;
  onFilter: (direction:string,company:string,query:string,history:boolean) => void;
  onSelect: (id:string) => void;
  onBookmark: (id:string) => void;
  children: ReactNode;
};

function SyncDetails({data, refreshing, message, refresh}: Pick<Props,'data'|'refreshing'|'message'|'refresh'>) {
  const delayed = Date.now() - Date.parse(data.generatedAt) > 12*3600000;
  return <details className="feed-status">
    <summary>{message ? '更新提示' : delayed ? '更新延迟' : '更新于 ' + chinaTime.format(new Date(data.generatedAt))}<ChevronDown size={16}/></summary>
    <div>
      <strong>最近一次采集</strong>
      <p>{new Date(data.generatedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}</p>
      {data.attemptedCount !== undefined && <p>核查 {data.attemptedCount} 条，成功 {data.successfulCount} 条{data.addedCount!==undefined && '，新收录 ' + data.addedCount + ' 条'}。</p>}
      {Object.entries(data.sources || {}).map(([host,source]) => <div className="feed-source" key={host}>
        <span>{names[host] || host}</span>
        <span>{source.successful} / {source.attempted}{source.discoveryErrors>0 && '，列表异常 ' + source.discoveryErrors + ' 次'}</span>
      </div>)}
      {data.errors.length>0 && <p>有 {data.errors.length} 次读取失败。此前已收录的岗位保留上次核查结果。</p>}
      <p>计划每 {data.intervalHours || 6} 小时分批核查。{delayed && '上次采集距今已超过 12 小时。'}</p>
      <button type="button" onClick={refresh} disabled={refreshing}>{refreshing ? '正在读取…' : '重新读取岗位库'}</button>
    </div>
  </details>;
}

export function VacancyDate({job}: {job: JobRecord}) {
  if (verificationOverdue(job)) return <span className="listing-alert">核查超期</span>;
  if (!usableJob(job)) return <span className="listing-alert">{job.availability==='unavailable' ? '来源失效' : '已截止'}</span>;
  const info=deadlineInfo(job);
  return <>
    {job.syncStatus === 'failed' && <span className="listing-alert">待核实　</span>}
    {info ? <time dateTime={info.dateTime} title="北京时间" className={info.relative?'closing-soon':undefined}>
      {info.label} {info.relative||'截止'}
    </time> : job.published ? <time dateTime={job.published}>{job.published.slice(0,10).replaceAll('-','/')} 发布</time> : null}
  </>;
}

export function DirectorySearch({label,value,onChange}: {
  label:string; value:string; onChange:(next:string)=>void;
}) {
  return <div className="search-jobs">
    <Search size={20} aria-hidden="true"/>
    <input maxLength={500} aria-label={label} value={value} placeholder={label} onChange={event=>onChange(event.target.value)}/>
    {value && <button type="button" aria-label="清空搜索" onClick={()=>onChange('')}><X size={18}/></button>}
  </div>;
}

export default function JobDirectory(props: Props) {
  const {data, results, pool, major, direction, company, search, history, onFilter, onSelect} = props;
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState('recent');
  const preferred = suggestedDirections(major);
  const relevance = new Map(results.map(job => [job.id, majorRelevance(major, job.title, job.requirements)]));
  const rank = (id:string) => preferred.includes(id) ? preferred.indexOf(id) : preferred.length;
  const counts = new Map<string,number>();
  for (const job of pool) {
    const id = classifyDirection(job.title);
    counts.set(id, (counts.get(id) || 0) + 1);
  }
  const categories = [...directions].sort((a,b)=>rank(a.id)-rank(b.id) || (counts.get(b.id)||0)-(counts.get(a.id)||0));
  const companies = [...new Set(pool.filter(job=>direction==='all'||classifyDirection(job.title)===direction).map(job=>job.company))].sort((a,b)=>a.localeCompare(b,'zh-CN'));
  if (company && !companies.includes(company)) companies.unshift(company);
  const now = Date.now();
  const ordered = [...results].sort((a,b) => {
    const active = Number(usableJob(b))-Number(usableJob(a));
    if (active) return active;
    if (sort==='company') return a.company.localeCompare(b.company,'zh-CN');
    if (sort==='deadline') {
      const closing = compareClosing(a,b,now);
      if (closing) return closing;
    }
    const byMajor = (relevance.get(b.id) ?? 0) - (relevance.get(a.id) ?? 0);
    if (byMajor) return byMajor;
    if (direction==='all' && preferred.length) {
      const diff = rank(classifyDirection(a.title))-rank(classifyDirection(b.title));
      if (diff) return diff;
    }
    return sourceDate(b).localeCompare(sourceDate(a)) || a.company.localeCompare(b.company,'zh-CN');
  });
  function choose(id:string) {
    onFilter(id,'',search,history);
    setFiltersOpen(false);
  }
  function category(id:string,label:string,count:number) {
    return <button key={id} type="button" aria-pressed={direction===id} onClick={()=>choose(id)}>{label}<span>{count}</span></button>;
  }
  function reset() {
    onFilter('all','','',false);
    setSort('recent');
    setFiltersOpen(false);
  }
  return <>
    <header className="directory-header">
      <h1 className="portal-heading">实习岗位</h1>
      <DirectorySearch label="搜索岗位、企业、城市或技能" value={search} onChange={value=>onFilter(direction,company,value,history)}/>
      <SyncDetails {...props}/>
    </header>
    {props.message && <p className="feed-warning" role="status">{props.message}</p>}
    <section className="jobs-board directory">
      <aside className="job-filters">
        <button className="mobile-filter-toggle" aria-expanded={filtersOpen} aria-controls="job-filter-fields" onClick={()=>setFiltersOpen(!filtersOpen)}>{direction==='all' && preferred.length ? major : directionLabel(direction)}<span>{filtersOpen?'收起筛选':'筛选岗位'} <ChevronDown size={15}/></span></button>
        <div id="job-filter-fields" className={filtersOpen?'filter-fields expanded':'filter-fields'}>
          <div className="career-filter">
            <MajorPicker value={major} onChange={value=>{
              props.onMajor(value);
              onFilter('all','',search,history);
              setSort('recent');
              setFiltersOpen(false);
            }}/>
            <label>目标企业<select value={company} onChange={event=>onFilter(direction,event.target.value,search,history)}>
              <option value="">不限企业</option>{companies.map(name=><option key={name}>{name}</option>)}
            </select></label>
            <label className="history-filter"><input type="checkbox" checked={history} onChange={event=>onFilter(direction,'',search,event.target.checked)}/> 包含历史岗位</label>
          </div>
          <div className="job-direction-index">
            <h2>岗位方向</h2>
            <div>{category('all','全部方向',pool.length)}
              {categories.map(item=>counts.has(item.id) || direction===item.id ? category(item.id,item.label.replace('实习',''),counts.get(item.id)||0) : null)}
            </div>
          </div>
        </div>
      </aside>
      <div className="job-results">
        <div className="directory-bar">
          <h2 aria-live="polite"><b>{results.length}</b> 个岗位<span>{new Set(results.map(job=>job.company)).size} 家企业</span></h2>
          <select aria-label="岗位排序" value={sort} onChange={event=>setSort(event.target.value)}>
            <option value="recent">{preferred.length ? '专业相关优先':'最近更新'}</option>
            <option value="deadline">最早截止</option>
            <option value="company">按企业排序</option>
          </select>
        </div>
        <div className="directory-tools">
          <ScheduleFinder jobs={results.filter(usableJob)} onSelect={job=>onSelect(job.id)}/>
          {props.children}
        </div>
        {!results.length && <div className="career-empty"><h3>没有符合条件的岗位</h3><button className="career-secondary" onClick={reset}>查看全部实习</button></div>}
        {ordered.map(job=>{
          const saved = props.favorites.includes(job.id);
          return <article className="vacancy" key={job.id}>
            <button type="button" className="vacancy-open" onClick={()=>onSelect(job.id)}>
              <strong>{job.title.replace(/[（(]J\d+[）)]$/, '')}</strong>
              <span className="vacancy-meta">{job.company}{job.city && <span>{job.city}</span>}
                {relevance.get(job.id) === 2 && <span className="major-mention">{job.requirements.includes(major) ? '任职要求' : '岗位名称'}提及「{major}」</span>}
              </span>
              <span className="vacancy-date"><VacancyDate job={job}/></span>
            </button>
            <button type="button" className="save-vacancy" aria-label={(saved?'取消收藏':'收藏')+job.title} title={saved?'取消收藏':'收藏岗位'} aria-pressed={saved} onClick={()=>props.onBookmark(job.id)}>
              <Bookmark size={19} fill={saved?'currentColor':'none'} strokeWidth={1.8}/>
            </button>
          </article>;
        })}
      </div>
    </section>
  </>;
}
