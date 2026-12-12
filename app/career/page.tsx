"use client";
import {useState,useEffect,useRef} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowLeft,Check,FileText,BookOpen,Download,ExternalLink,Layers,ChevronRight} from 'lucide-react';
import snapshot from '@/data/jobs.json';
import {JobFeed,parseJobFeed,usableJob,matchesSearch} from '@/lib/job-feed';
import {skillRules,requirementEvidence} from '@/lib/career';
import {parseResume,storageKey} from '@/lib/resume';
import './career.css';
import './directory.css';
import JobDirectory from './job-directory';
import {practiceResources} from '@/lib/practice-resources';
import {careerStorageKey,parseCareerDraft} from '@/lib/career-storage';
import {majors,classifyDirection,directionLabel} from '@/lib/career-directions';
import {exportPracticePlan} from '@/lib/career-export';

import Certificates from './certificates';
import Applications from './applications';
import {newApplication,type Application} from '@/lib/applications';
import {RequirementGroups,Changes,Coursework} from './preparation-tools';
import JobComparison from './job-comparison';
import CompetitionDirectory from './competitions';
import ProjectDirectory from './projects';
type Status=''|'已有实践'|'学过待实践'|'需要学习';
export default function Career(){
 const [data,setData]=useState<JobFeed>(snapshot);const [feedMessage,setFeedMessage]=useState('');const [showClosed,setShowClosed]=useState(false);
 const [refreshKey,setRefreshKey]=useState(0);const [refreshing,setRefreshing]=useState(false);
 useEffect(()=>{let active=true;async function refresh(){setRefreshing(true);try{const r=await fetch('/api/jobs',{cache:'no-store'});if(!r.ok)throw Error();const value=await r.json();const feed=parseJobFeed(value);if(active){setData(feed);setFeedMessage(value.warning||'');}}catch{if(active)setFeedMessage('暂时无法读取岗位库，当前显示上次获取的数据。');}finally{if(active)setRefreshing(false);}}refresh();const timer=setInterval(refresh,300000);return()=>{active=false;clearInterval(timer);};},[refreshKey]);
 const [direction,setDirection]=useState('all');const [major,setMajor]=useState(majors[0]);
 const [search,setSearch]=useState('');
 function filterJobs(nextDirection:string, nextCompany:string, query:string, history:boolean) {
   setDirection(nextDirection); setCompany(nextCompany); setSearch(query); setShowClosed(history); setJobId('');
 }
 const [step,setStep]=useState(0); const [jobId,setJobId]=useState('');
 const [company,setCompany]=useState(''); const [material,setMaterial]=useState(''); const [states,setStates]=useState<Record<string,Status>>({});const [message,setMessage]=useState('');
 const [completed,setCompleted]=useState<Record<string,boolean>>({});const [notes,setNotes]=useState<Record<string,string>>({});const [ready,setReady]=useState(false);const [saveState,setSaveState]=useState('正在读取本地进度');const restoreInput=useRef<HTMLInputElement>(null);
 const [applications,setApplications]=useState<Application[]>([]);
 const [favorites,setFavorites]=useState<string[]>([]);
 function toggleFavorite(id:string){setFavorites(prev=>prev.includes(id)?prev.filter(key=>key!==id):[...prev,id]);}
 function applyDraft(raw:unknown){const d=parseCareerDraft(raw);setDirection(d.direction||'data');setSearch('');setMajor(d.major||majors[0]);setStep(d.step);setFavorites(d.favorites||[]);setApplications(d.applications||[]);setCompany(data.jobs.some(j=>j.company===d.company)?d.company:'');setJobId(data.jobs.some(j=>j.id===d.jobId&&(!d.company||j.company===d.company))?d.jobId:'');setMaterial(d.material);setStates(d.states as Record<string,Status>);setCompleted(d.completed);setNotes(d.notes);}
 useEffect(()=>{try{const raw=localStorage.getItem(careerStorageKey);if(raw)applyDraft(JSON.parse(raw));}catch{setMessage('未能读取旧进度，请尝试导入备份。');}finally{setReady(true);}},[]);
 useEffect(()=>{if(!ready)return;setSaveState('保存中…');const timer=setTimeout(()=>{try{localStorage.setItem(careerStorageKey,JSON.stringify({version:1,applications,favorites,direction,major,step,company,jobId,material,states,completed,notes}));setSaveState('已保存到当前浏览器');}catch{setSaveState('本地保存失败，请导出备份');}},300);return()=>clearTimeout(timer);},[ready,applications,favorites,direction,major,step,company,jobId,material,states,completed,notes]);
 function backup(){const u=URL.createObjectURL(new Blob([JSON.stringify({version:1,applications,favorites,direction,major,step,company,jobId,material,states,completed,notes},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='求职准备备份.json';a.click();URL.revokeObjectURL(u);}
 async function restore(file?:File){if(!file)return;try{if(file.size>16*1024*1024)throw Error('备份过大');const d=parseCareerDraft(JSON.parse(await file.text()));if(!window.confirm('导入将替换当前求职准备进度，是否继续？'))return;applyDraft(d);setMessage('已恢复备份。');}catch{setMessage('备份格式无效，当前进度未修改。');}}
 const pool = data.jobs.filter(job => (showClosed || usableJob(job)) && matchesSearch(job,search));
 const jobs = pool.filter(job => (direction==='all' || classifyDirection(job.title)===direction) &&
   (!company || job.company===company) && (!jobId || job.id===jobId));
 const selectedJob = jobs.find(job => job.id === jobId);
 const activeDirection = selectedJob ? classifyDirection(selectedJob.title) : direction;
 const [detailTab,setDetailTab]=useState(0);
 const relevantProjects = selectedJob
   ? skillRules.filter(rule => rule.pattern.test(selectedJob.requirements))
   : [];
 function selectJob(id: string) {
   setDetailTab(0);
   window.scrollTo(0,0);
   if (id !== jobId) setJobId(id);
 }
 const analysisJobs=jobs.filter(usableJob);
 const needs=skillRules.map(rule=>({...rule,evidence:analysisJobs.flatMap(j=>requirementEvidence(j.requirements,rule.pattern).map(text=>({text,job:j})))})).filter(r=>r.evidence.length);
 const skillSummary = needs.map(({name,evidence})=>{
   const postings = new Map(evidence.map(entry=>[entry.job.id,entry]));
   return {name, postings:[...postings.values()], companies:new Set(evidence.map(entry=>entry.job.company)).size};
 }).sort((a,b)=>b.companies-a.companies || b.postings.length-a.postings.length);
 function importResume(){try{const raw=localStorage.getItem(storageKey);if(!raw){setMessage('当前浏览器还没有已保存简历，请直接填写经历。');return;}const r=parseResume(JSON.parse(raw));setMaterial([...r.education,...r.projects,...r.experience].map(e=>[e.title,e.subtitle,e.description].filter(Boolean).join(' · ')).join('\n\n')+'\n\n技能：'+r.skills);setStates({});setMessage('已载入经历和技能，不包含姓名、电话及照片。');}catch{setMessage('未能读取简历，请直接填写经历。');}}
 const plans=needs.filter(n=>states[n.name]==='学过待实践'||states[n.name]==='需要学习');
 function download(){const text=exportPracticePlan({direction:directionLabel(activeDirection),major,jobs:analysisJobs,plans,states,completed,notes,resources:practiceResources});const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='岗位实践计划.txt';a.click();URL.revokeObjectURL(u);}
 const confirmed=needs.filter(n=>states[n.name]).length;

 return <div className="career-app">
 <nav className="career-top"><Link href="/" className="career-brand"><span><Layers size={20}/></span>大学生求职准备站</Link><nav className="workspace-navigation" aria-label="工作台区域"><button aria-current={step===0?'page':undefined} onClick={()=>{selectJob('');setStep(0);}}>找实习</button><button aria-current={step>0?'page':undefined} onClick={()=>{setStep(1);window.scrollTo(0,0);}}>我的准备</button></nav><Link href="/" className="career-editor"><FileText size={16}/> 简历编辑器 <ChevronRight size={14}/></Link></nav>
 <main className="career">{(step>0 || selectedJob) && <h1 className="portal-heading">{step===0 ? selectedJob?.title : '我的准备'}</h1>}
 {step>0 && <><p>{selectedJob ? selectedJob.company+' · '+selectedJob.title : directionLabel(activeDirection)}</p><div className="career-save"><span role="status">{saveState}</span><div><button onClick={backup} disabled={!ready}>导出进度备份</button><button onClick={()=>restoreInput.current?.click()} disabled={!ready}>恢复备份</button><input type="file" accept=".json" hidden ref={restoreInput} onChange={e=>{restore(e.target.files?.[0]);e.target.value='';}}/></div></div><nav className="detail-tabs" aria-label="我的准备">{['我的经历','实践计划','收藏与对比','投递记录'].map((label,i)=><button key={label} aria-pressed={step===i+1} onClick={()=>setStep(i+1)}>{label}</button>)}</nav></>}
 {message&&<p className="career-note" role="status">{message}</p>}
 <div className="career-layout"><div className="career-main">
 {step===0&&!selectedJob&&<JobDirectory
   data={data} pool={pool} results={jobs} direction={direction} company={company} major={major} search={search}
   history={showClosed} favorites={favorites} message={feedMessage} refreshing={refreshing}
   refresh={()=>setRefreshKey(value=>value+1)} onMajor={setMajor} onFilter={filterJobs}
   onSelect={selectJob} onBookmark={toggleFavorite}>
 <details className="job-analysis-tools"><summary>技能需求统计</summary>
 <p className="sample-caption">统计 {analysisJobs.length} 个未标记截止的岗位。同一企业多次提到同一项技能，只计一次。</p>
 {skillSummary.length ? <div className="skill-evidence-list">{skillSummary.map(skill=><details key={skill.name}>
 <summary><strong>{skill.name}</strong><span>{skill.companies} 家企业 · {skill.postings.length} 条岗位</span></summary>
 {skill.postings.map(({job,text})=><blockquote key={job.id}><p>{text}</p><a href={job.url} target="_blank" rel="noreferrer">{job.company} · {job.title}</a></blockquote>)}
 </details>)}</div> : <p>还没识别出具体技能，可以点开职位看原文。</p>}
 </details>
 </JobDirectory>}
  {step===4&&<Applications items={applications} onChange={setApplications}/>}
 {step===3&&<JobComparison jobs={data.jobs} favorites={favorites} onRemove={toggleFavorite} onBrowse={()=>{selectJob('');setStep(0);}}/>}
 {step===1&&<section className="career-panel"><div className="career-section-head"><div><h2>我的经历</h2></div><FileText size={24}/></div><div className="career-import"><span>已经在简历编辑器填写过？</span><button onClick={importResume}>载入已有经历 <ArrowRight size={14}/></button></div><label className="career-material">你做过什么？<textarea maxLength={30000} rows={5} value={material} onChange={e=>{setMaterial(e.target.value);setStates({});}} placeholder="比如：小组作业里，我用 Excel 整理过问卷。SQL 上课学过，还没自己用过。"/></label><Coursework material={material}/><div className="career-confirm-title"><h3>这些技能，你用过哪些？</h3><span>{confirmed} / {needs.length} 已确认</span></div>
 {needs.map(n=><article className="career-skill" key={n.name}><div><h3>{n.name}</h3><small>{new Set(n.evidence.map(e=>e.job.id)).size}/{analysisJobs.length} 条岗位提及</small></div><p>{material.trim()?(n.pattern.test(material)?'经历中找到相关词语，请确认是否有实际产出。':'经历中暂未找到相关词语，你可以按实际情况确认。'):'先填写或载入经历，再选择准备情况。'}</p><div className="career-choices" role="group" aria-label={n.name+'准备情况'}>{(['已有实践','学过待实践','需要学习'] as Status[]).map(t=><button key={t} disabled={!material.trim()} aria-pressed={states[n.name]===t} className={states[n.name]===t?'selected':''} onClick={()=>setStates({...states,[n.name]:states[n.name]===t?'':t})}>{states[n.name]===t&&<Check size={14}/>} {t}</button>)}</div><details><summary>查看招聘原文依据</summary>{n.evidence.map((e,i)=><blockquote key={i}>{e.text}<a href={e.job.url} target="_blank" rel="noreferrer">来源：{e.job.title} ↗</a></blockquote>)}</details></article>)}<div className="career-bottom"><button className="career-secondary" onClick={()=>setStep(0)}><ArrowLeft size={15}/> 返回岗位</button><button className="career-primary" disabled={!confirmed} onClick={()=>setStep(2)}>查看实践计划 <ArrowRight size={16}/></button></div></section>}
 {step===2&&<section className="career-panel"><div className="career-section-head"><div><h2>实践计划</h2></div><BookOpen size={24}/></div>{confirmed<needs.length&&<p className="career-note">{needs.length-confirmed} 项技能待确认</p>}{!plans.length?<div className="career-empty"><BookOpen size={36}/><h3>{confirmed?'还没选需要练的技能':'还没有练习计划'}</h3><p>{confirmed?'你勾过的技能都已做过。想再练哪一项，可以回去改。':'在「我的经历」里选一项「学过待实践」或「需要学习」，这里就会出现对应的练习。'}</p><button className="career-primary" onClick={()=>setStep(1)}>返回确认经历 <ArrowRight size={16}/></button></div>:<>{plans.map((p,i)=><article className="career-plan" key={p.name}><div className="career-plan-kicker">练习 {String(i+1).padStart(2,'0')} </div><h3>{p.project}</h3><div className="career-progress"><progress aria-label={p.project+'完成进度'} max={p.steps.length} value={p.steps.filter((_,k)=>completed[p.name+':'+k]).length}/><span>{p.steps.filter((_,k)=>completed[p.name+':'+k]).length} / {p.steps.length} 步已完成</span></div><p>岗位提及 {p.name}，你确认了“{states[p.name]}”。{states[p.name]==='需要学习'?'建议先学习基础操作，再开始任务。':''}</p><ol>{p.steps.map((s,k)=><li key={s}><label className="career-task"><input type="checkbox" checked={!!completed[p.name+":"+k]} onChange={e=>setCompleted({...completed,[p.name+":"+k]:e.target.checked})}/><span>{s}</span></label></li>)}</ol><label className="career-material">我的实践记录与作品链接<textarea rows={3} maxLength={5000} value={notes[p.name]||''} onChange={e=>setNotes({...notes,[p.name]:e.target.value})} placeholder="记录实际完成的工作、结果和作品地址；勾选只表示自我记录，不是能力认证。"/></label><div className="career-resources"><h4>{practiceResources[p.name]?.length?'从这些资源开始':'整理你的实践成果'}</h4>{practiceResources[p.name]?.map(r=><div key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.title} <ExternalLink size={12}/></a><p>{r.note}</p></div>)}<details><summary>成果说明怎么写？</summary><p>问题：我想回答什么？<br/>数据：来源、字段与限制是什么？<br/>方法：为什么这样处理？<br/>结果：展示图表和结论，说明不确定性。<br/>个人贡献：列出自己完成的工作和作品链接。</p></details></div><div className="career-deliverable"><b><Check size={16}/> 做完后留存</b><p>{p.deliverables}</p></div></article>)}<div className="career-bottom"><button className="career-secondary" onClick={()=>setStep(1)}>调整准备情况</button><button className="career-primary" onClick={download}><Download size={16}/> 下载实践计划</button></div></>}</section>}
 {step===0 && selectedJob && <section className="career-panel role-detail">
 <button className="career-secondary" onClick={()=>selectJob('')}>← 返回岗位列表</button>
 <p>{selectedJob.company}　{selectedJob.city}{typeof selectedJob.deadline==='string' && '　截止日期 '+selectedJob.deadline}</p>
 {!usableJob(selectedJob) && <p className="listing-alert">该岗位已列入历史记录，投递前请核实招聘状态。</p>}
 {selectedJob.syncStatus==='failed' && <p className="listing-alert">最近一次核查未成功，请先查看招聘原文。</p>}<div className="role-actions"><button className="career-secondary" disabled={!ready} onClick={()=>{if(!applications.some(a=>a.id===selectedJob.id))setApplications([...applications,newApplication(selectedJob)]);setStep(4);}}>{applications.some(a=>a.id===selectedJob.id)?'查看投递记录':'记录投递'}</button><a href={selectedJob.url} target="_blank" rel="noreferrer">招聘原文 ↗</a><button className="career-secondary" disabled={!ready} aria-pressed={favorites.includes(selectedJob.id)} onClick={()=>toggleFavorite(selectedJob.id)}>{favorites.includes(selectedJob.id)?'已收藏':'收藏岗位'}</button>{favorites.includes(selectedJob.id)&&<button className="career-secondary" onClick={()=>setStep(3)}>去对比</button>}{usableJob(selectedJob)&&<button className="career-primary" onClick={()=>{setStep(1);window.scrollTo(0,0);}}>用我的经历对照这个岗位</button>}</div>
 <nav className="detail-tabs" aria-label="本岗位详情">{['岗位要求','项目练习','竞赛','证书'].map((label,i)=><button key={label} aria-pressed={detailTab===i} onClick={()=>setDetailTab(i)}>{label}</button>)}</nav>
 {detailTab===0 && <div>{selectedJob.duties && <><h3>岗位职责</h3><p className="pre">{selectedJob.duties}</p></>}{selectedJob.requirements && <><h3>任职要求</h3><RequirementGroups job={selectedJob}/><p className="pre">{selectedJob.requirements}</p></>}<Changes job={selectedJob}/><details className="role-source"><summary>来源与核查记录</summary><p>{selectedJob.source || '百度招聘官网'}<br/>{selectedJob.published ? '发布日期：'+selectedJob.published : '来源刷新日期：'+(selectedJob.refreshedAt||'未注明')}<br/>最近成功核查：{new Date(selectedJob.lastVerifiedAt || selectedJob.collectedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}</p></details></div>}
 {detailTab===1 && <ProjectDirectory matchedProjects={selectedJob ? relevantProjects : []} direction={activeDirection} major={major} jobs={analysisJobs} completed={completed} notes={notes} ready={ready} onComplete={(key,value)=>setCompleted(prev=>({...prev,[key]:value}))} onNote={(key,value)=>setNotes(prev=>({...prev,[key]:value}))}/>}
 {detailTab===2 && <CompetitionDirectory direction={activeDirection} savedJobs={data.jobs.filter(j=>favorites.includes(j.id))}/>}
 {detailTab===3 && <Certificates direction={activeDirection}/>}
 </section>}</div></div>
 </main></div>;
}
