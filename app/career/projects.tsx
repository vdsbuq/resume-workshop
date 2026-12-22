'use client';
import {useState} from 'react';
import ResumeProject from './resume-project';
import {recommendedProjects} from '@/lib/project-recommendations';
import {skillRules,requirementEvidence} from '@/lib/career';
import type {JobRecord} from '@/lib/job-feed';
import {exportPracticePlan} from '@/lib/career-export';
import {directionLabel} from '@/lib/career-directions';
import {practiceResources} from '@/lib/practice-resources';
import {practiceKey, type PracticeNeed} from '@/lib/practice-plans';

type Props = {
  matchedProjects:typeof skillRules;
  direction:string; major:string;
  jobs:JobRecord[];
  completed:Record<string,boolean>;
  notes:Record<string,string>;
  onComplete:(key:string,value:boolean)=>void;
  onNote:(key:string,value:string)=>void;
  onViewPlans?:()=>void;
  ready:boolean;
};

function downloadText(filename:string, text:string) {
  const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;
  a.download=filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ProjectDirectory({
  matchedProjects,direction,major,jobs,completed,notes,onComplete,onNote,onViewPlans,ready,
}:Props) {
  const [onlySaved,setOnlySaved]=useState(false);
  const [status,setStatus]=useState('all');
  const saved=skillRules.filter(p=>completed[practiceKey(p.name)]);
  const finished=(p:typeof skillRules[number])=>p.steps.every((_,i)=>completed[p.name+':'+i]);
  const pool=onlySaved?saved:[...new Set([...matchedProjects,...recommendedProjects(direction)])];
  const projects=pool.filter(p=>status==='all'||(status==='done'?finished(p):!finished(p)));

  function exportResults() {
    const text=saved.map(p=>[p.project,finished(p)?'步骤已勾选完成（个人记录）':'进行中',
      notes[p.name]?.trim()||'尚未填写实际成果'].join('\n')).join('\n\n');
    downloadText('我的实践成果.txt','我的实践成果记录\n\n'+text);
  }

  function download(p:PracticeNeed) {
    const text=exportPracticePlan({
      direction:onlySaved?'我的跨方向实践':directionLabel(direction), major,
      jobs:onlySaved?[]:jobs, plans:[{...p, saved:!!completed[practiceKey(p.name)]}],
      states:{}, completed, notes, resources:practiceResources,
    });
    downloadText(p.project+'.txt',text);
  }

  return <section className="career-panel project-directory" id="project-recommendations">
    <div className="career-section-head"><div><h2>项目练习</h2></div></div>
    <label className="project-toggle">
      <input type="checkbox" checked={onlySaved} onChange={e=>setOnlySaved(e.target.checked)}/> 只看我已加入的练习
    </label>
    <div className="project-overview">
      <span>已加入 <b>{saved.length}</b> 项</span>
      <span>步骤完成 <b>{saved.filter(finished).length}</b> 项</span>
      <span>已记录成果 <b>{saved.filter(p=>notes[p.name]?.trim()).length}</b> 项</span>
    </div>
    <div className="project-actions">
      <label>项目进度 <select aria-label="项目进度" value={status} onChange={e=>setStatus(e.target.value)}>
        <option value="all">全部进度</option>
        <option value="active">待完成</option>
        <option value="done">步骤已完成</option>
      </select></label>
      <button className="career-secondary" disabled={!ready||!saved.length} onClick={exportResults}>导出全部实践成果</button>
    </div>
    <div className="project-grid">{projects.map(p=>{
      const evidence=(onlySaved?[]:jobs).flatMap(j=>requirementEvidence(j.requirements,p.pattern)
        .slice(0,1).map(text=>({text,job:j})));
      const count=p.steps.filter((_,i)=>completed[p.name+':'+i]).length;
      const key=practiceKey(p.name);
      const joined=!!completed[key];
      return <article className="project-card" key={p.name}>
        <span className="competition-status">{evidence.length?'岗位相关练习':onlySaved?'自选练习':'同方向练习'} · {p.name}</span>
        <h3>{p.project}</h3>
        {evidence.length>0 && <p className="project-reason">岗位原文：“{evidence[0].text}”</p>}
        <p><b>预期成果</b>　{p.deliverables}</p>
        <div className="project-actions">
          <button className={joined?'career-secondary':'career-primary'} disabled={!ready} aria-pressed={joined}
            onClick={()=>onComplete(key,!joined)}>{joined?'移出自选':'加入实践计划'}</button>
          {joined && onViewPlans && <button className="career-primary" onClick={onViewPlans}>查看实践计划</button>}
          <button className="career-secondary" onClick={()=>download({...p,evidence})}>下载项目任务书</button>
          <ResumeProject name={p.project} record={notes[p.name]||''}/>
        </div>
        <div className="career-progress">
          <progress aria-label={p.project+'项目进度'} max={p.steps.length} value={count}/>
          <span>{count} / {p.steps.length} 步</span>
        </div>
        <details open={joined}>
          <summary>练习步骤和笔记</summary>
          <ol>{p.steps.map((s,i)=><li key={s}>
            <label className="career-task">
              <input type="checkbox" disabled={!ready} checked={!!completed[p.name+':'+i]}
                onChange={e=>onComplete(p.name+':'+i,e.target.checked)}/>
              <span>{s}</span>
            </label>
          </li>)}</ol>
          <label className="career-material">实际完成的工作与作品链接
            <textarea disabled={!ready} rows={3} maxLength={5000} value={notes[p.name]||''}
              onChange={e=>onNote(p.name,e.target.value)} placeholder="记录个人分工、实际成果和作品地址。"/>
          </label>
        </details>
        {evidence.length>0 && <details>
          <summary>查看招聘出处</summary>
          {evidence.slice(0,3).map(e=><blockquote key={e.job.id}>{e.text}<br/>
            <a href={e.job.url} target="_blank" rel="noreferrer">{e.job.company} · {e.job.title} ↗</a>
          </blockquote>)}
        </details>}
      </article>;
    })}</div>
    {!projects.length&&<p className="career-note">没有符合条件的项目，请调整筛选条件。</p>}
  </section>;
}
