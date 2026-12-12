"use client";
import {useState,useEffect} from 'react';
import SiteHeader from '../site-header';
import snapshot from '@/data/jobs.json';
import {JobFeed,parseJobFeed,usableJob,matchesSearch} from '@/lib/job-feed';
import {skillRules,requirementEvidence} from '@/lib/career';
import {parseResume,storageKey} from '@/lib/resume';
import './career.css';
import './directory.css';
import './preparation.css';
import JobDirectory from './job-directory';
import Preparation, {type Status} from './preparation';
import {practiceResources} from '@/lib/practice-resources';
import {careerStorageKey,parseCareerDraft} from '@/lib/career-storage';
import {majors,classifyDirection,directionLabel} from '@/lib/career-directions';
import {exportPracticePlan} from '@/lib/career-export';

import Certificates from './certificates';
import {newApplication,type Application} from '@/lib/applications';
import {RequirementGroups,Changes} from './preparation-tools';
import CompetitionDirectory from './competitions';
import ProjectDirectory from './projects';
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
 const [completed,setCompleted]=useState<Record<string,boolean>>({});const [notes,setNotes]=useState<Record<string,string>>({});const [ready,setReady]=useState(false);const [saveState,setSaveState]=useState('正在读取本地进度');
 const [applications,setApplications]=useState<Application[]>([]);
 const [favorites,setFavorites]=useState<string[]>([]);
 function toggleFavorite(id:string){setFavorites(prev=>prev.includes(id)?prev.filter(key=>key!==id):[...prev,id]);}
 function applyDraft(raw:unknown){const d=parseCareerDraft(raw);setDirection(d.direction||'data');setSearch('');setMajor(d.major||majors[0]);setStep(d.step);setFavorites(d.favorites||[]);setApplications(d.applications||[]);setCompany(data.jobs.some(j=>j.company===d.company)?d.company:'');setJobId(data.jobs.some(j=>j.id===d.jobId&&(!d.company||j.company===d.company))?d.jobId:'');setMaterial(d.material);setStates(d.states as Record<string,Status>);setCompleted(d.completed);setNotes(d.notes);}
 useEffect(()=>{
   try {
     const raw = localStorage.getItem(careerStorageKey);
     if (raw) applyDraft(JSON.parse(raw));
   } catch { setMessage('未能读取旧进度，请尝试导入备份。'); }
   // An explicit destination from the editor takes precedence over the saved tab.
   const url = new URL(window.location.href);
   const view = url.searchParams.get('view');
   if (view === 'jobs' || view === 'preparation') {
     setStep(view === 'jobs' ? 0 : 1);
     if (view === 'jobs') setJobId('');
     url.searchParams.delete('view');
     window.history.replaceState(null, '', url);
   }
   setReady(true);
 },[]);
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

 return <div className="career-app">
 <SiteHeader current={step === 0 ? 'jobs' : 'preparation'}
   onJobs={() => { selectJob(''); setStep(0); }}
   onPreparation={() => { setStep(1); window.scrollTo(0,0); }} />
 <main className="career">
 {step===0 && selectedJob && <h1 className="portal-heading">{selectedJob.title}</h1>}
 {step===0 && message && <p className="career-note" role="status">{message}</p>}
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
 {step>0 && <Preparation
   key={step} step={step} onStep={next=>{setStep(next); setMessage(''); window.scrollTo(0,0);}}
   ready={ready} saveState={saveState} message={message} backup={backup} restore={restore}
   jobs={data.jobs} selectedJob={selectedJob} direction={directionLabel(activeDirection)}
   scope={[company,search.trim()].filter(Boolean).join(' · ')} jobCount={analysisJobs.length}
   onBrowse={()=>{selectJob('');setStep(0);setMessage('');}}
   favorites={favorites} onRemove={toggleFavorite} applications={applications} onApplications={setApplications}
   material={material} onMaterial={value=>{setMaterial(value);setStates({});setMessage('');}} importResume={importResume}
   needs={needs} states={states} onStatus={(name,value)=>setStates(prev=>({...prev,[name]:value}))}
   plans={plans} completed={completed} notes={notes} download={download}
   onComplete={(key,value)=>setCompleted(prev=>({...prev,[key]:value}))}
   onNote={(key,value)=>setNotes(prev=>({...prev,[key]:value}))}
 />}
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
