"use client";
import {useState,useEffect,useMemo,useRef} from 'react';
import SiteHeader from '../site-header';
import snapshot from '@/data/jobs.json';
import {usableJob,jobSearch,prepareJob} from '@/lib/job-feed';
import {watchJobFeed,type FeedView} from '@/lib/job-refresh';
import {skillRules,requirementEvidence} from '@/lib/career';
import {parseResume,storageKey} from '@/lib/resume';
import './career.css';
import './directory.css';
import './preparation.css';
import './skill-demand.css';
import './interview.css';
import {JobInterview,type PracticeProps} from './interview';
import {saveSheet,type InterviewSheet} from '@/lib/interview-records';
import SkillDemand from './skill-demand';
import {buildPracticePlans,practiceKey} from '@/lib/practice-plans';
import JobDirectory from './job-directory';
import JobHeader from './job-header';
import './job-header.css';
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
 const [{feedData,feedMessage},setFeed]=useState<FeedView>({feedData:snapshot,feedMessage:''});
 const data=useMemo(()=>({...feedData,jobs:feedData.jobs.map(prepareJob)}),[feedData]);
 const [showClosed,setShowClosed]=useState(false);
 const [refreshKey,setRefreshKey]=useState(0);const [refreshing,setRefreshing]=useState(false);
 useEffect(()=>watchJobFeed(setFeed,setRefreshing),[refreshKey]);
 const [direction,setDirection]=useState('all');const [major,setMajor]=useState(majors[0]);
 const [search,setSearch]=useState('');
 function filterJobs(nextDirection:string, nextCompany:string, query:string, history:boolean) {
   setDirection(nextDirection); setCompany(nextCompany); setSearch(query); setShowClosed(history); setJobId('');
 }
 const [step,setStep]=useState(0); const [jobId,setJobId]=useState('');
 const [detailTab,setDetailTab]=useState(0);
 const [company,setCompany]=useState(''); const [material,setMaterial]=useState(''); const [states,setStates]=useState<Record<string,Status>>({});const [message,setMessage]=useState('');
 const [completed,setCompleted]=useState<Record<string,boolean>>({});const [notes,setNotes]=useState<Record<string,string>>({});const [ready,setReady]=useState(false);const [saveState,setSaveState]=useState('正在读取本地进度');
 const [applications,setApplications]=useState<Application[]>([]);
 const [interviews,setInterviews]=useState<InterviewSheet[]>([]);
 const practice:PracticeProps={
   interviews,material,saveState,
   onSaveInterview:sheet=>setInterviews(previous=>saveSheet(previous,sheet)),
 };
 const [favorites,setFavorites]=useState<string[]>([]);
 function toggleFavorite(id:string){setFavorites(prev=>prev.includes(id)?prev.filter(key=>key!==id):[...prev,id]);}
 const [storageBlocked,setStorageBlocked]=useState(false);
 function applyDraft(raw:unknown){
   const d=parseCareerDraft(raw);
   setDirection(d.direction||'all');setSearch(d.search??'');setShowClosed(d.showClosed??false);
   setMajor(d.major||majors[0]);setStep(d.step);setFavorites(d.favorites||[]);
   setApplications(d.applications||[]);setInterviews(d.interviews??[]);
   setDetailTab(d.detailTab??0);
   setCompany(d.company);setJobId(d.jobId);setMaterial(d.material);
   setStates(d.states as Record<string,Status>);setCompleted(d.completed);setNotes(d.notes);
 }
 useEffect(()=>{
   try {
     const raw = localStorage.getItem(careerStorageKey);
     if (raw) applyDraft(JSON.parse(raw));
   } catch { setStorageBlocked(true);setSaveState('未读取到旧进度，已暂停自动保存');setMessage('旧进度无法读取，请在「我的准备」中导入备份。'); }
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
 const draft=useMemo(()=>({version:1,applications,interviews,favorites,direction,major,step,company,search,showClosed,jobId,detailTab,material,states,completed,notes}),
   [applications,interviews,favorites,direction,major,step,company,search,showClosed,jobId,detailTab,material,states,completed,notes]);
 useEffect(()=>{
   if(!ready || storageBlocked)return;
   try {
     localStorage.setItem(careerStorageKey,JSON.stringify(draft));
     setSaveState('已保存到当前浏览器');
   } catch {setSaveState('本地保存失败，请导出备份');}
 },[ready,storageBlocked,draft]);
 function backup(){const u=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='求职准备备份.json';a.click();URL.revokeObjectURL(u);}
 async function restore(file?:File){if(!file)return;try{if(file.size>16*1024*1024)throw Error('备份过大');const d=parseCareerDraft(JSON.parse(await file.text()));if(!window.confirm('导入将替换当前求职准备进度，是否继续？'))return;applyDraft(d);setStorageBlocked(false);setMessage('已恢复备份。');}catch{setMessage('备份格式无效，当前进度未修改。');}}
 const pool = useMemo(()=>{
   const matches=jobSearch(search);
   return data.jobs.filter(job => (showClosed || usableJob(job)) && matches(job));
 },[data,showClosed,search]);
 const scoped = useMemo(()=>pool.filter(job=>!company || job.company===company),[pool,company]);
 const jobs = useMemo(()=>scoped.filter(job=>direction==='all' || classifyDirection(job.title)===direction),[scoped,direction]);
 const selectedJob = data.jobs.find(job=>job.id===jobId);
 const activeDirection = selectedJob ? classifyDirection(selectedJob.title) : direction;
 const relevantProjects = selectedJob ? skillRules.filter(rule=>rule.pattern.test(selectedJob.requirements)) : [];
 const returnTo = useRef<{scroll:number;focus:HTMLElement|null}|null>(null);
 function selectJob(id:string) {
   if(id) {
     returnTo.current = step===0 ? {scroll:window.scrollY,focus:document.activeElement as HTMLElement|null} : null;
   }
   setDetailTab(0);
   setJobId(id);
   setStep(0);
   setMessage('');
   window.scrollTo(0,0);
 }
 function backToList() {
   const previous=returnTo.current;
   selectJob('');
   if(previous) requestAnimationFrame(()=>{
     previous.focus?.focus({preventScroll:true});
     window.scrollTo(0,previous.scroll);
   });
 }
 function viewPlans() { setStep(2); setMessage(''); window.scrollTo(0,0); }
 const scope = [company,search.trim()].filter(Boolean).join(' · ');
 const analysisJobs=useMemo(()=>(selectedJob?[selectedJob]:jobs).filter(usableJob),[selectedJob,jobs]);
 const needs=useMemo(()=>skillRules.map(rule=>({...rule,evidence:analysisJobs.flatMap(job=>
   rule.pattern.test(job.requirements)?requirementEvidence(job.requirements,rule.pattern).map(text=>({text,job})):[])
 })).filter(r=>r.evidence.length),[analysisJobs]);
 function importResume(){try{const raw=localStorage.getItem(storageKey);if(!raw){setMessage('当前浏览器还没有已保存简历，请直接填写经历。');return;}const r=parseResume(JSON.parse(raw));const imported=[...r.education,...r.projects,...r.experience].map(e=>[e.title,e.subtitle,e.description].filter(Boolean).join(' · ')).join('\n\n')+'\n\n技能：'+r.skills;
 if(imported.length>30000){setMessage('经历超过3万字，请选取与岗位相关的部分粘贴。');return;}
 setMaterial(imported);setMessage('已载入经历和技能，不包含姓名、电话及照片。');}catch{setMessage('未能读取简历，请直接填写经历。');}}
 const plans=buildPracticePlans(needs,states,completed);
 function download(){const text=exportPracticePlan({direction:directionLabel(activeDirection),major,jobs:analysisJobs,plans,states,completed,notes,resources:practiceResources});const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='岗位实践计划.txt';a.click();URL.revokeObjectURL(u);}

 if(!ready)return <div className="career-app"><main className="career" aria-busy="true">正在读取岗位和准备进度…</main></div>;
 return <div className="career-app">
 <SiteHeader current={step === 0 ? 'jobs' : 'preparation'}
   onJobs={() => { selectJob(''); setStep(0); }}
   onPreparation={() => { setStep(1); window.scrollTo(0,0); }} />
 <main className="career">
 {step===0 && message && <p className="career-note" role="status">{message}</p>}
 <div className="career-layout"><div className="career-main">
 {step===0&&<div hidden={!!selectedJob}><JobDirectory
   data={data} pool={pool} results={jobs} direction={direction} company={company} major={major} search={search}
   history={showClosed} favorites={favorites} message={feedMessage} refreshing={refreshing}
   refresh={()=>setRefreshKey(value=>value+1)} onMajor={setMajor} onFilter={filterJobs}
   onSelect={selectJob} onBookmark={toggleFavorite}>
 <SkillDemand jobs={scoped} direction={direction} scope={scope} generatedAt={data.generatedAt} ready={ready}
   completed={completed} onSave={name=>setCompleted(prev=>({...prev,[practiceKey(name)]:true}))}
   onViewPlans={viewPlans} onSelect={selectJob}/>
 </JobDirectory></div>}
 {step>0 && <Preparation
   key={step} step={step} onStep={next=>{setStep(next); setMessage(''); window.scrollTo(0,0);}}
   ready={ready} saveState={saveState} message={message} backup={backup} restore={restore}
   jobs={data.jobs} selectedJob={selectedJob} direction={directionLabel(activeDirection)}
   scope={selectedJob?'':scope} jobCount={analysisJobs.length}
   onOpenJob={selectJob} onBrowse={()=>{selectJob('');setStep(0);setMessage('');}}
   favorites={favorites} onRemove={toggleFavorite} applications={applications} onApplications={setApplications}
   practice={practice} onDeleteInterview={id=>setInterviews(prev=>prev.filter(item=>item.jobId!==id))}
   material={material} onMaterial={value=>{setMaterial(value);setMessage('');}} importResume={importResume}
   needs={needs} states={states} onStatus={(name,value)=>setStates(prev=>({...prev,[name]:value}))}
   plans={plans} completed={completed} notes={notes} download={download}
   onComplete={(key,value)=>setCompleted(prev=>({...prev,[key]:value}))}
   onNote={(key,value)=>setNotes(prev=>({...prev,[key]:value}))}
 />}
 {step===0 && selectedJob && <section className="career-panel role-detail">
 <JobHeader job={selectedJob} saved={favorites.includes(selectedJob.id)}
   applied={applications.some(item=>item.id===selectedJob.id)}
   onBack={backToList} onSave={()=>toggleFavorite(selectedJob.id)}
   onCompare={()=>{setStep(3);window.scrollTo(0,0);}}
   onRecord={()=>{
     setApplications(prev=>prev.some(item=>item.id===selectedJob.id)?prev:[newApplication(selectedJob),...prev]);
     setStep(4);window.scrollTo(0,0);
   }}
   onAssess={()=>{setStep(1);window.scrollTo(0,0);}}/>
 <nav className="detail-tabs" aria-label="本岗位详情">{['岗位要求','项目练习','竞赛','证书','面试练习'].map((label,i)=><button key={label} aria-pressed={detailTab===i} onClick={()=>setDetailTab(i)}>{label}</button>)}</nav>
 {detailTab===0 && <div>{selectedJob.duties && <><h3>岗位职责</h3><p className="pre">{selectedJob.duties}</p></>}{selectedJob.requirements && <><h3>任职要求</h3><RequirementGroups job={selectedJob}/><p className="pre">{selectedJob.requirements}</p></>}<Changes job={selectedJob}/><details className="role-source"><summary>来源与核查记录</summary><p>{selectedJob.source || '百度招聘官网'}<br/>{selectedJob.published ? '发布日期：'+selectedJob.published : '来源刷新日期：'+(selectedJob.refreshedAt||'未注明')}<br/>最近成功核查：{new Date(selectedJob.lastVerifiedAt || selectedJob.collectedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'})}</p></details></div>}
 {detailTab===1 && <ProjectDirectory onViewPlans={viewPlans} matchedProjects={selectedJob ? relevantProjects : []} direction={activeDirection} major={major} jobs={analysisJobs} completed={completed} notes={notes} ready={ready} onComplete={(key,value)=>setCompleted(prev=>({...prev,[key]:value}))} onNote={(key,value)=>setNotes(prev=>({...prev,[key]:value}))}/>}
 {detailTab===2 && <CompetitionDirectory direction={activeDirection} savedJobs={data.jobs.filter(j=>favorites.includes(j.id))}/>}
 {detailTab===3 && <Certificates direction={activeDirection}/>}
 {detailTab===4 && <JobInterview job={selectedJob} practice={practice}/>}
 </section>}</div></div>
 </main></div>;
}
