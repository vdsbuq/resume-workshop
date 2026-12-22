import {useMemo, useState} from 'react';
import {ChevronDown, Download} from 'lucide-react';
import {usableJob, type JobRecord} from '@/lib/job-feed';
import {directionLabel} from '@/lib/career-directions';
import {demandCsv, demandReport, groupVacancies, percent, type Frequency} from '@/lib/skill-demand';
import {practiceKey} from '@/lib/practice-plans';
import {skillRules} from '@/lib/career';

type Props = {
  jobs:JobRecord[];
  direction:string;
  scope:string;
  generatedAt:string;
  ready:boolean;
  completed:Record<string,boolean>;
  onSelect:(id:string)=>void;
  onSave:(name:string)=>void;
  onViewPlans:()=>void;
};

function Highlight({text,skill}:{text:string;skill:string}) {
  const match=skillRules.find(s=>s.name===skill)?.pattern.exec(text);
  if(!match) return text;
  return <>{text.slice(0,match.index)}<mark>{match[0]}</mark>{text.slice(match.index+match[0].length)}</>;
}

function Examples({value,label,skill,onSelect}:{value:Frequency;label:string;skill:string;onSelect:Props['onSelect']}) {
  const [limit,setLimit] = useState(3);
  const {postings,companies} = value;
  if (!postings.length) return null;
  return <section className="demand-clips">
    <h4>{label} · {companies}家企业，{postings.length}个岗位</h4>
    {postings.slice(0,limit).map(({job,text})=><blockquote key={job.id}>
      <button type="button" className="demand-link" onClick={()=>onSelect(job.id)}>{job.company} · {job.title}{job.syncStatus==='failed'?'（待核实）':''}</button>
      <p><Highlight text={text} skill={skill}/></p>
      <a href={job.url} target="_blank" rel="noreferrer">招聘原文 ↗</a>
    </blockquote>)}
    {limit<postings.length && <button className="demand-link" type="button" onClick={()=>setLimit(n=>n+5)}>更多岗位（剩余{postings.length-limit}个）</button>}
  </section>;
}

function DemandTable({jobs,direction,scope,generatedAt,completed,ready,onSelect,onSave,onViewPlans}:Props) {
  const [main,setMain] = useState(direction);
  const [compare,setCompare] = useState('');
  const [all,setAll] = useState(false);
  const [expanded,setExpanded] = useState('');
  const [includePending,setIncludePending]=useState(false);
  const pending=useMemo(()=>jobs.filter(job=>job.syncStatus==='failed' && usableJob(job)).length,[jobs]);
  const groups = useMemo(()=>groupVacancies(jobs,includePending),[jobs,includePending]);
  const options = [...groups.keys()].sort((a,b)=>groups.get(b)!.length-groups.get(a)!.length);
  if (!groups.has(main)) options.push(main);
  const secondary = groups.has(compare) ? compare : '';
  const report = useMemo(()=>demandReport(groups,main,secondary),[groups,main,secondary]);
  const {rows,cohorts} = report;
  function download() {
    const filters=[scope,includePending?'含待核实岗位':'已排除待核实岗位'].filter(Boolean).join(' · ');
    const url=URL.createObjectURL(new Blob([demandCsv(report,filters,generatedAt)],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;
    a.download=cohorts.map(item=>item.label).join('与')+'-技能需求.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="demand-table">
    <div className="demand-controls">
      {['统计方向','对比方向'].map((label,index)=><label key={label}>
        {label}
        <select value={index?secondary:main} onChange={event=>{
          const next=event.target.value;
          if(index) setCompare(next);
          else {
            setMain(next);
            if(next===secondary) setCompare(main);
          }
          setExpanded('');
          setAll(false);
        }}>
          {index===1 && <option value="">不对比</option>}
          {options.filter(id=>!index||id!==main).map(id=><option value={id} key={id}>
            {directionLabel(id)}（{groups.get(id)?.length??0}）
          </option>)}
        </select>
      </label>)}
      {pending>0 && <label className="demand-pending">
        <input type="checkbox" checked={includePending} onChange={e=>setIncludePending(e.target.checked)}/>
        包含待核实岗位（{pending}）
      </label>}
      <button className="demand-link" type="button" disabled={!rows.length} onClick={download}><Download size={16}/>导出统计表</button>
    </div>
    {scope && <p className="demand-scope">当前筛选条件　{scope}</p>}
    {!rows.length ? <p className="demand-scope">{cohorts.every(c=>!c.size)?'当前筛选条件下没有可统计的岗位。':'这些岗位的任职要求中未识别到技能。'}</p> :
    <>
      <div className="demand-line demand-head">
        <span>技能</span>
        {cohorts.map(group=><span key={group.id}>{group.label}<span className="demand-size">{group.size}个岗位</span></span>)}
        <span/>
      </div>
      {(all ? rows : rows.slice(0,5)).map(({name,project,values})=>{
        const saved = completed[practiceKey(name)];
        const isOpen=expanded===name;
        return <div key={name} className="demand-entry">
          <button type="button" className="demand-line" aria-expanded={isOpen} onClick={()=>setExpanded(isOpen?'':name)}>
            <strong>{name}</strong>
            {values.map((value,i)=><span className="demand-rate" key={cohorts[i].id}>
              <span>{value.postings.length}个岗位</span>
              <b>{percent(value.share)}</b>
              <span aria-hidden className="demand-track"><span style={{width:percent(value.share??0)}}/></span>
            </span>)}
            <ChevronDown size={16} aria-hidden/>
          </button>
          {isOpen && <div className="demand-detail">
            <div className="demand-practice">
              <strong>项目练习 · {project}</strong>
              <button type="button" disabled={!ready} className="career-secondary"
                onClick={saved?onViewPlans:()=>onSave(name)}>{saved?'查看实践计划':'加入实践计划'}</button>
            </div>
            {values.map((value,i)=><Examples key={cohorts[i].id} skill={name} value={value} label={cohorts[i].label} onSelect={onSelect}/>)}
          </div>}
        </div>;
      })}
      <div className="demand-footer">
        <span>提及率＝任职要求提到该技能的岗位数÷该方向岗位总数。每个岗位只计一次，历史岗位除外。</span>
        {rows.length>5 && <button type="button" className="demand-link" onClick={()=>{setAll(!all);setExpanded('');}}>{all?'收起':'全部'+rows.length+'项技能'}</button>}
      </div>
    </>}
  </div>;
}

export default function SkillDemand(props:Props) {
  const [open,setOpen] = useState(false);
  return <details className="job-analysis-tools" onToggle={e=>setOpen(e.currentTarget.open)}>
    <summary>技能需求统计</summary>
    {open && <DemandTable key={props.direction} {...props}/>}
  </details>;
}
