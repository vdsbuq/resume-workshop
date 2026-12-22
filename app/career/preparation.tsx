import {useRef, useState} from 'react';
import {
  ArrowRight, Bookmark, BriefcaseBusiness, ChevronDown, ChevronRight,
  Download, ExternalLink, FileInput, ListChecks, MessagesSquare, NotebookPen, Send, Upload,
} from 'lucide-react';
import type {Application} from '@/lib/applications';
import type {JobRecord} from '@/lib/job-feed';
import {needsPractice, practiceKey, type PracticeNeed, type PracticePlan} from '@/lib/practice-plans';
import {practiceResources} from '@/lib/practice-resources';
import Applications from './applications';
import {InterviewHistory,type PracticeProps} from './interview';
import JobComparison from './job-comparison';
import {DirectorySearch} from './job-directory';
import {Coursework} from './preparation-tools';
import ResumeProject from './resume-project';

const levels = ['已有实践', '学过待实践', '需要学习'] as const;
export type Status = '' | typeof levels[number];

type Props = {
  step:number; onStep:(next:number)=>void;
  ready:boolean; saveState:string; message:string;
  backup:()=>void; restore:(file?:File)=>Promise<void>;
  jobs:JobRecord[]; selectedJob?:JobRecord; direction:string; scope:string; jobCount:number;
  onOpenJob:(id:string)=>void; onBrowse:()=>void; favorites:string[]; onRemove:(id:string)=>void;
  applications:Application[]; onApplications:(items:Application[])=>void;
  practice:PracticeProps; onDeleteInterview:(id:string)=>void;
  material:string; onMaterial:(text:string)=>void; importResume:()=>void;
  needs:PracticeNeed[]; states:Record<string,Status>; onStatus:(name:string,value:Status)=>void;
  plans:PracticePlan[]; completed:Record<string,boolean>; notes:Record<string,string>;
  onComplete:(key:string,checked:boolean)=>void; onNote:(name:string,text:string)=>void;
  download:()=>void;
};

const sections = [
  {title:'我的经历', icon:NotebookPen, search:'搜索岗位技能'},
  {title:'实践计划', icon:ListChecks, search:'搜索练习或技能'},
  {title:'收藏与对比', icon:Bookmark, search:'搜索收藏的岗位、企业或城市'},
  {title:'投递记录', icon:Send, search:'搜索投递的岗位或企业'},
  {title:'面试练习', icon:MessagesSquare, search:'搜索练习岗位、企业或题目方向'},
];

function Backup({ready, saveState, backup, restore}: Pick<Props,'ready'|'saveState'|'backup'|'restore'>) {
  const picker = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  function close() { if (menu.current) menu.current.open=false; }
  return <div className="prep-backup">
    <details ref={menu} className="feed-status" onBlur={e=>{
      if (!e.currentTarget.contains(e.relatedTarget)) close();
    }} onKeyDown={e=>{
      if (e.key==='Escape') { close(); e.currentTarget.querySelector('summary')?.focus(); }
    }}>
      <summary><span role="status">{saveState==='已保存到当前浏览器' ? '已保存' : saveState}</span>
        <span>备份</span><ChevronDown size={16}/></summary>
      <div>
        <strong>求职准备备份</strong>
        <p>进度保存在当前浏览器。换设备时可导入备份。</p>
        <button disabled={!ready} onClick={()=>{backup();close();}}><Download size={16}/>导出进度备份</button>
        <button disabled={!ready} onClick={()=>{close();picker.current?.click();}}><Upload size={16}/>恢复备份</button>
      </div>
    </details>
    <input type="file" accept=".json" hidden ref={picker} onChange={event=>{
      const file=event.target.files?.[0];
      event.target.value='';
      void restore(file);
    }}/>
  </div>;
}

function Skills({p,query,clear}: {p:Props; query:string; clear:()=>void}) {
  const {material, needs, states, onStep, onStatus} = p;
  const filled = Boolean(material.trim());
  const confirmed = needs.filter(n=>states[n.name]).length;
  const visible = needs.filter(n=>n.name.toLowerCase().includes(query));
  return <section className="job-results prep-panel">
    <div className="directory-bar prep-bar">
      <h2>我的经历</h2>
      <button className="prep-link" onClick={p.importResume}><FileInput size={17}/>从简历导入</button>
    </div>
    <div className="prep-entry">
      <textarea aria-label="个人经历" maxLength={30000} rows={4} value={material}
        onChange={event=>p.onMaterial(event.target.value)}
        placeholder="填写课程项目、实习或社团经历。例如，用 Excel 整理问卷，按年级统计各选项的占比。"/>
      <Coursework material={material}/>
    </div>
    <div className="directory-tools prep-tools prep-skill-bar">
      <h3>岗位技能</h3>
      <span aria-live="polite">{query ? '找到 '+visible.length+' 项' : '已确认 '+confirmed+' / '+needs.length}</span>
      {p.plans.length>0 && <button className="prep-link" onClick={()=>onStep(2)}>查看实践计划 <ChevronRight size={15}/></button>}
      {!filled && needs.length>0 && <span>填写经历后可标记掌握情况</span>}
    </div>
    {!visible.length && <div className="career-empty">
      <h3>{query?'没有匹配的技能':'当前岗位暂无可对照的技能'}</h3>
      <button className="career-secondary" onClick={query?clear:p.onBrowse}>{query?'清空搜索':'选择其他岗位'}</button>
    </div>}
    {visible.map(n=>{
      const count = new Set(n.evidence.map(e=>e.job.id)).size;
      return <article className="prep-row prep-skill" key={n.name}>
        <div className="prep-skill-name">
          <h3>{n.name}</h3>
          {filled && <span>{n.pattern.test(material)?'经历中已提及':'经历中未提及'}</span>}
        </div>
        <details>
          <summary>{count} 个岗位提及<ChevronDown size={15}/></summary>
          {n.evidence.map(({job,text},i)=><blockquote key={job.id+':'+i}>
            {text}<a href={job.url} target="_blank" rel="noreferrer">{job.company} · {job.title} <ExternalLink size={13}/></a>
          </blockquote>)}
        </details>
        <div className="prep-levels" role="group" aria-label={n.name+'准备情况'}>
          {levels.map(level=>{
            const active=states[n.name]===level;
            return <button key={level} disabled={!filled && !active} aria-pressed={active}
              onClick={()=>onStatus(n.name,active?'':level)}>{level}</button>;
          })}
        </div>
      </article>;
    })}
    {visible.length>0 && <div className="prep-footer">
      <button className="career-secondary" onClick={()=>onStep(0)}>返回岗位</button>
      <button className="career-primary" disabled={!confirmed && !p.plans.length} onClick={()=>onStep(2)}>查看实践计划 <ArrowRight size={16}/></button>
    </div>}
  </section>;
}

function Plans({p,query,clear}: {p:Props; query:string; clear:()=>void}) {
  const {plans, states, needs, completed, onStep} = p;
  const pending = needs.filter(n=>!states[n.name]).length;
  const savedCount = plans.filter(plan=>plan.saved).length;
  const visible = plans.filter(n=>[n.name,n.project,...n.steps,p.notes[n.name]||''].some(t=>t.toLowerCase().includes(query)));
  return <section className="job-results prep-panel">
    <div className="directory-bar prep-bar">
      <h2>实践计划<span>{plans.length} 项练习</span></h2>
      {plans.length>0 && <button className="prep-link" onClick={p.download}><Download size={16}/>下载全部计划</button>}
    </div>
    <div className="directory-tools prep-tools">
      {savedCount>0 && <span>自选 {savedCount} 项</span>}
      {needs.length>0 && <span>{pending ? pending+' 项技能待确认' : '技能已全部确认'}</span>}
      <button className="prep-link" onClick={()=>onStep(1)}>调整准备情况 <ChevronRight size={15}/></button>
    </div>
    {!visible.length && <div className="career-empty">
      <h3>{query?'没有匹配的练习':'暂无实践计划'}</h3>
      {query ? <button className="career-primary" onClick={clear}>清空搜索</button> : <>
        <p>从岗位详情的「项目练习」中挑选项目，或在「我的经历」中标记需要练习的技能。</p>
        <div className="prep-plan-start">
          <button className="career-primary" onClick={p.onBrowse}>找实习</button>
          {needs.length>0 && <button className="career-secondary" onClick={()=>onStep(1)}>确认岗位技能</button>}
        </div>
      </>}
    </div>}
    {visible.map(plan=>{
      const {name,project,steps,deliverables,saved,evidence} = plan;
      const sources = new Map(evidence.map(e=>[e.job.id,e]));
      const fromAssessment = sources.size>0 && needsPractice(states[name]);
      const done=steps.filter((_,i)=>completed[name+':'+i]).length;
      const resources=practiceResources[name] || [];
      return <article className="prep-row prep-plan" key={name}>
        <div className="prep-row-head">
          <div className="prep-row-title">
            <h3>{project}</h3>
            <div className="vacancy-meta">
              {name}
              <span>{saved ? (fromAssessment?'自选练习 · 岗位对照':'自选练习') : '岗位对照'}</span>
              {states[name] && <span>{states[name]}</span>}
            </div>
          </div>
          <button type="button" className="prep-link" disabled={!p.ready}
            onClick={()=>p.onComplete(practiceKey(name),!saved)}>
            {saved?'移出自选':'加入自选'}
          </button>
        </div>
        <div className="career-progress"><progress aria-label={project+'完成进度'} max={steps.length} value={done}/><span>{done} / {steps.length} 步已完成</span></div>
        {steps.map((task,i)=><label className="career-task" key={task}>
          <input type="checkbox" checked={!!completed[name+':'+i]} onChange={e=>p.onComplete(name+':'+i,e.target.checked)}/>
          <span>{task}</span>
        </label>)}
        <p><strong>预期成果</strong>　{deliverables}</p>
        <label>实践记录与作品链接
          <textarea rows={3} maxLength={5000} value={p.notes[name]||''} onChange={e=>p.onNote(name,e.target.value)}
            placeholder="记录自己完成的工作、结果和作品地址。"/>
        </label>
        <div className="project-actions">
          <ResumeProject name={project} record={p.notes[name]||''}/>
        </div>
        {sources.size>0 && <details><summary>查看{sources.size}个岗位的要求原文</summary>
          {[...sources.values()].map(({text,job})=><blockquote key={job.id}>
            {text}<a href={job.url} target="_blank" rel="noreferrer">{job.company} · {job.title} <ExternalLink size={13}/></a>
          </blockquote>)}
        </details>}
        {resources.length>0 && <details><summary>学习资源</summary>
          {resources.map(r=><p key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.title} <ExternalLink size={13}/></a>　{r.note}</p>)}
        </details>}
        <details><summary>如何整理实践成果</summary>
          <p>说明要解决的问题、数据来源与限制、采用的方法和结果，附上个人分工与作品链接。</p>
        </details>
      </article>;
    })}
  </section>;
}

export default function Preparation(p:Props) {
  const {step,selectedJob,jobCount} = p;
  const [search,setSearch] = useState('');
  const query=search.trim().toLowerCase();
  const clear=()=>setSearch('');
  const counts=[
    p.needs.length ? p.needs.filter(n=>p.states[n.name]).length+' / '+p.needs.length : '0',
    p.plans.length, p.favorites.length, p.applications.length, p.practice.interviews.length,
  ];
  return <>
    <header className="directory-header prep-header">
      <h1 className="portal-heading">我的准备</h1>
      <DirectorySearch value={search} onChange={setSearch} label={sections[step-1].search}/>
      <Backup ready={p.ready} saveState={p.saveState} backup={p.backup} restore={p.restore}/>
    </header>
    {p.message && <p role="status" className="prep-message">{p.message}</p>}
    <div className="jobs-board directory preparation">
      <aside className="job-filters prep-sidebar">
        <nav className="job-direction-index prep-index" aria-label="我的准备">
          <h2>准备事项</h2>
          <div>{sections.map(({title,icon:Icon},i)=>
            <button key={title} type="button" aria-label={title} aria-pressed={step===i+1}
              onClick={()=>p.onStep(i+1)}>
              <Icon size={17} aria-hidden="true"/>{title}<span>{counts[i]}</span>
            </button>
          )}</div>
        </nav>
        {step<=2 && <div className="prep-scope">
          <h2><BriefcaseBusiness size={17}/>对照岗位</h2>
          <button type="button" onClick={()=>p.onStep(0)}>
            <span>{selectedJob?.title || p.direction}</span>
            <ChevronRight size={16}/>
            <span>{selectedJob?.company || [p.scope,jobCount+' 个岗位'].filter(Boolean).join(' · ')}</span>
          </button>
        </div>}
      </aside>
      {step===1 && <Skills p={p} query={query} clear={clear}/>}
      {step===2 && <Plans p={p} query={query} clear={clear}/>}
      {step===3 && <JobComparison onOpenJob={p.onOpenJob} jobs={p.jobs} favorites={p.favorites} onRemove={p.onRemove}
        onBrowse={p.onBrowse} query={query} onClear={clear}/>}
      {step===4 && <Applications practice={p.practice} items={p.applications} onChange={p.onApplications}
        onBrowse={p.onBrowse} query={query} onClear={clear}/>}
      {step===5 && <InterviewHistory practice={p.practice} onBrowse={p.onBrowse} query={query}
        onClear={clear} onDelete={p.onDeleteInterview}/>}
    </div>
  </>;
}
