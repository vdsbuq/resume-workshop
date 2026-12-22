import {useState} from 'react';
import {stages, type Application} from '@/lib/applications';
import {JobInterview,type PracticeProps} from './interview';

type Props = {
  practice: PracticeProps;
  items: Application[];
  onChange: (items: Application[]) => void;
  query: string;
  onClear: () => void;
  onBrowse: () => void;
};

export default function Applications({items, onChange, practice, query, onClear, onBrowse}: Props) {
  const [month, setMonth] = useState('');
  const [active,setActive] = useState('');
  const terms = query.trim().toLowerCase().split(/\s+/);
  const visible = items.filter(item => {
    if (month && !item.date.startsWith(month)) return false;
    const text = [item.title, item.company].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });

  function edit(id: string, patch: Partial<Application>) {
    onChange(items.map(item => item.id === id ? {...item, ...patch} : item));
  }

  function clearFilters() {
    setMonth('');
    onClear();
  }

  return <section className="job-results prep-panel applications">
    <div className="directory-bar prep-bar">
      <h2>投递记录<span aria-live="polite">共 {visible.length} 条</span></h2>
      <label className="prep-month">投递月份
        <input type="month" value={month} onChange={event => setMonth(event.target.value)}/>
      </label>
    </div>
    <div className="directory-tools prep-tools">
      {stages.map(stage => <span key={stage}>{stage} {visible.filter(item => item.stage === stage).length}</span>)}
      {visible.length > 0 && (month || query.trim()) && <button type="button" className="prep-link" onClick={clearFilters}>清空筛选</button>}
    </div>
    {visible.length === 0 && <div className="career-empty">
      <h3>{items.length ? '没有符合条件的投递记录' : '暂无投递记录'}</h3>
      {!items.length && <p>在岗位详情中选择“记录投递”，即可跟踪进展。</p>}
      <button type="button" className="career-primary" onClick={items.length ? clearFilters : onBrowse}>
        {items.length ? '清空筛选' : '找实习'}
      </button>
    </div>}
    {visible.map(item => <article className="prep-row" key={item.id}>
      <div className="prep-row-head">
        <div className="prep-row-title">
          <h3>{item.title.replace(/[（(]J\d+[）)]$/, '')}</h3>
          <div className="vacancy-meta">{item.company}</div>
        </div>
        <button type="button" className="prep-link" onClick={() => {
          if (window.confirm('删除这条投递记录？')) onChange(items.filter(record => record.id !== item.id));
        }}>删除记录</button>
      </div>
      <div className="planner-fields">
        <label>投递日期
          <input type="date" value={item.date} onChange={event => {
            if (event.target.value) edit(item.id, {date: event.target.value});
          }}/>
        </label>
        <label>简历版本
          <input maxLength={120} value={item.version} placeholder="如运营版" onChange={event => edit(item.id, {version: event.target.value})}/>
        </label>
        <label>当前进展
          <select value={item.stage} onChange={event => edit(item.id, {stage: event.target.value})}>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select>
        </label>
      </div>
      <details><summary>投递时的岗位要求</summary><p className="pre">{item.requirements || '原文未注明'}</p></details>
      <button className="prep-link" type="button" aria-expanded={active===item.id}
        onClick={()=>setActive(active===item.id?'':item.id)}>{active===item.id?'收起练习':'面试练习'}</button>
      {active===item.id && <JobInterview job={item} practice={practice}/>}
    </article>)}
  </section>;
}
