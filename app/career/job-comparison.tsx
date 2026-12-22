import {useState} from 'react';
import {requirementEvidence, skillRules} from '@/lib/career';
import {matchesSearch, type JobRecord} from '@/lib/job-feed';
import {VacancyDate} from './job-directory';

import {Changes} from './preparation-tools';

type Props = {
  jobs: JobRecord[];
  favorites: string[];
  onRemove: (id: string) => void;
  onOpenJob: (id:string) => void;
  onBrowse: () => void;
  query: string;
  onClear: () => void;
};

export default function JobComparison({jobs, favorites, onRemove, onOpenJob, onBrowse, query, onClear}: Props) {
  const [selection,setSelection] = useState<string[]>([]);
  const records = new Map(jobs.map(job=>[job.id,job]));
  const visible = favorites.filter(id => {
    const job = records.get(id);
    return job ? matchesSearch(job, query) : !query.trim();
  });
  const compared = jobs.filter(job=>favorites.includes(job.id) && selection.includes(job.id));
  const skills = skillRules.map(rule=>{
    const evidence = compared.map(job=>requirementEvidence(job.requirements,rule.pattern)[0]);
    return {rule,evidence,count:evidence.filter(Boolean).length};
  }).filter(skill=>skill.count).sort((a,b)=>b.count-a.count);
  const shared = skills.filter(skill=>skill.count>=2);

  function toggle(id:string) {
    setSelection(compared.some(job=>job.id===id)
      ? compared.filter(job=>job.id!==id).map(job=>job.id)
      : [...compared.map(job=>job.id),id].slice(0,3));
  }

  return <section className="job-results prep-panel comparison">
    <div className="directory-bar prep-bar">
      <h2>收藏与对比<span aria-live="polite">共 {visible.length} 个岗位</span></h2>
      {favorites.length > 0 && <button type="button" className="prep-link" onClick={onBrowse}>继续找实习</button>}
    </div>
    <div className="directory-tools prep-tools">
      <span>勾选 2 至 3 个岗位对比</span>
      <span aria-live="polite">已选 {compared.length} 个</span>
      {compared.length > 0 && <button type="button" className="prep-link" onClick={() => setSelection([])}>清空选择</button>}
    </div>
    {!visible.length && <div className="career-empty">
      <h3>{favorites.length ? '没有符合条件的收藏岗位' : '暂无收藏岗位'}</h3>
      <button type="button" className="career-primary" onClick={favorites.length ? onClear : onBrowse}>
        {favorites.length ? '清空搜索' : '找实习'}
      </button>
    </div>}
    {visible.map(id => {
      const job = records.get(id);
      const checked = compared.some(item => item.id === id);
      const checkboxId = 'compare-' + id;
      return <article className="prep-row" key={id}>
        <div className="prep-row-head">
          <input type="checkbox" id={checkboxId} checked={checked} disabled={!job || (!checked && compared.length === 3)} onChange={() => toggle(id)}/>
          <div className="prep-row-title">
            <h3><label htmlFor={checkboxId}>{job ? job.title.replace(/[（(]J\d+[）)]$/, '') : '岗位已移出目录'}</label></h3>
            {job && <div className="vacancy-meta">
              {job.company}{job.city && <span>{job.city}</span>}
              <span><VacancyDate job={job}/></span>
            </div>}
          </div>
          {job && <button type="button" className="prep-link" onClick={()=>onOpenJob(id)}>查看岗位</button>}
          <button type="button" className="prep-link" onClick={() => {
            setSelection(previous => previous.filter(key => key !== id));
            onRemove(id);
          }}>取消收藏</button>
        </div>
        {job && <Changes job={job}/>}
      </article>;
    })}
    {compared.length>=2 && <div className="comparison-report">
      <div className="comparison-scroll" tabIndex={0} aria-label="岗位对比表">
        <table><caption>任职要求对比</caption><thead><tr><th scope="col">对比项</th>{compared.map(job=><th key={job.id} scope="col"><a href={job.url} target="_blank" rel="noreferrer">{job.title}</a></th>)}</tr></thead>
          <tbody><tr><th scope="row">企业</th>{compared.map(job=><td key={job.id}>{job.company}</td>)}</tr>
          <tr><th scope="row">城市</th>{compared.map(job=><td key={job.id}>{job.city||'详见原文'}</td>)}</tr>
          <tr><th scope="row">招聘时间</th>{compared.map(job=><td key={job.id}><VacancyDate job={job}/></td>)}</tr>
          {skills.map(({rule,evidence})=><tr key={rule.name}><th scope="row">{rule.name}</th>{compared.map((job,i)=><td key={job.id}>{evidence[i]?<details><summary>查看原句</summary><p>{evidence[i]}</p></details>:'原文未提及'}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <h3>共同技能练习</h3>
      {shared.length ? shared.map(({rule,evidence})=><details key={rule.name}>
        <summary>{rule.project}（{rule.name}）</summary>
        <p>{compared.filter((_,i)=>evidence[i]).map(job=>job.company+' · '+job.title).join('、')}</p>
        <ol>{rule.steps.map(step=><li key={step}>{step}</li>)}</ol>
      </details>) : <p>暂未找到共同的技能要求。</p>}
    </div>}
  </section>;
}
