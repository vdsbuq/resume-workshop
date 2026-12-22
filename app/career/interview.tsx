import {useMemo, useState} from 'react';
import {Check, ChevronLeft, ChevronRight, Download, FileText} from 'lucide-react';
import {parseResume,storageKey} from '@/lib/resume';
import {createSheet,exportSheet,type InterviewJob,type InterviewSheet} from '@/lib/interview-records';

export type PracticeProps = {
  interviews:InterviewSheet[];
  material:string;
  saveState:string;
  onSaveInterview:(sheet:InterviewSheet)=>void;
};

function download(sheet:InterviewSheet) {
  const url=URL.createObjectURL(new Blob([exportSheet(sheet)],{type:'text/plain;charset=utf-8'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=sheet.company.replace(/[\\/:*?"<>|]/g,'').slice(0,45)+'-面试练习.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function answered(sheet:InterviewSheet) {
  return sheet.questions.filter(q=>q.answer.trim()).length;
}

type EditorProps = Pick<PracticeProps,'saveState'|'onSaveInterview'> & {
  sheet:InterviewSheet;
  saved:boolean;
  job?:InterviewJob;
};

function Editor({sheet,saved,job,saveState,onSaveInterview}:EditorProps) {
  const {questions}=sheet;
  const [index,setIndex]=useState(()=>Math.max(0,questions.findIndex(q=>!q.answer.trim())));
  const [message,setMessage]=useState('');
  const current=Math.min(index,questions.length-1);
  const q=questions[current];
  const count=answered(sheet);
  function write(answer:string) {
    onSaveInterview({...sheet,questions:questions.map(item=>item.id===q.id?{...item,answer}:item)});
  }
  function matchResume() {
    if (!job) return;
    try {
      const raw=localStorage.getItem(storageKey);
      if (!raw) { setMessage('没有找到已保存的简历。请先在简历编辑器填写项目或实习经历。');return; }
      const resume=parseResume(JSON.parse(raw));
      const entries=[...resume.projects,...resume.experience];
      const material=entries.map(entry=>entry.description).join('\n').slice(0,30000);
      const matched=createSheet(job,material);
      const byId=new Map(matched.questions.map(item=>[item.id,item.experience]));
      const total=questions.filter(item=>byId.get(item.id)).length;
      if (!total) { setMessage('简历的项目和实习经历中还没有找到相关描述。');return; }
      onSaveInterview({...sheet,questions:questions.map(item=>({...item,experience:byId.get(item.id)||item.experience}))});
      setMessage('已为'+total+'道题匹配简历片段。'+(entries.some(entry=>/虚构/.test(entry.title+entry.description))?'简历含示例内容，请核对经历。':''));
    } catch { setMessage('无法读取简历，请在简历编辑器检查保存状态。'); }
  }
  return <div className="interview-editor">
    <div className="interview-tools">
      <strong aria-live="polite">已答 {count} / {questions.length} 题</strong>
      {job && <button type="button" onClick={matchResume}><FileText size={16}/>从简历找素材</button>}
      <button type="button" onClick={()=>download(sheet)}><Download size={16}/>下载练习稿</button>
    </div>
    {message && <p role="status" className="interview-status">{message}</p>}
    <div className="interview-body">
      <nav aria-label="面试题目">
        {questions.map((item,i)=><button key={item.id} type="button" aria-current={current===i?'step':undefined}
          onClick={()=>setIndex(i)}>
          <span>{String(i+1).padStart(2,'0')}</span>{item.topic}
          {item.answer.trim() && <Check size={16} aria-label="已回答"/>}
        </button>)}
      </nav>
      <div className="interview-answer">
        <h3 aria-live="polite">{q.question}</h3>
        {q.source && <p><b>招聘原文</b>{q.source}</p>}
        {q.experience && <p><b>相关经历</b>{q.experience}</p>}
        <label>我的回答
          <textarea key={q.id} rows={4} maxLength={2000} value={q.answer} onChange={e=>write(e.target.value)}
            placeholder="写下你的思路、具体做法和判断依据。"/>
        </label>
        <details key={q.id}><summary>面试追问</summary><p>{q.followUp}</p></details>
        <div className="interview-controls">
          {!saved ? <button type="button" onClick={()=>onSaveInterview(sheet)}>保存这组题</button> :
            <span role="status">{saveState==='已保存到当前浏览器'?'已保存到「我的准备」':saveState}</span>}
          <button type="button" disabled={current===0} onClick={()=>setIndex(current-1)}><ChevronLeft size={16}/>上一题</button>
          {current<questions.length-1 ?
            <button type="button" className="interview-next" onClick={()=>setIndex(current+1)}>下一题<ChevronRight size={16}/></button> :
            questions.slice(0,-1).some(item=>!item.answer.trim()) ?
              <button type="button" className="interview-next" onClick={()=>setIndex(questions.findIndex(item=>!item.answer.trim()))}>查看未答题</button> :
              <button type="button" className="interview-next" onClick={()=>setIndex(0)}>回到首题</button>}
        </div>
      </div>
    </div>
  </div>;
}

export function JobInterview({job,practice}:{job:InterviewJob;practice:PracticeProps}) {
  const existing=practice.interviews.find(item=>item.jobId===job.id);
  const sheet=useMemo(()=>existing??createSheet(job,practice.material),[existing,job,practice.material]);
  return <Editor key={job.id} sheet={sheet} saved={!!existing} job={job}
    saveState={practice.saveState} onSaveInterview={practice.onSaveInterview}/>;
}

export function InterviewHistory({practice,query,onClear,onBrowse,onDelete}:{
  practice:PracticeProps;query:string;onClear:()=>void;onBrowse:()=>void;onDelete:(id:string)=>void;
}) {
  const terms=query.split(/\s+/);
  const visible=practice.interviews.filter(item=>{
    const text=[item.title,item.company,...item.questions.map(q=>q.topic)].join(' ').toLowerCase();
    return terms.every(term=>text.includes(term));
  });
  return <section className="job-results prep-panel interview-history">
    <div className="directory-bar prep-bar">
      <h2>面试练习<span aria-live="polite">{visible.length} 个岗位</span></h2>
      <button className="prep-link" type="button" onClick={onBrowse}>找实习</button>
    </div>
    {!visible.length && <div className="career-empty">
      <h3>{query?'没有匹配的练习':'还没有保存的面试题'}</h3>
      {query ? <button type="button" className="career-secondary" onClick={onClear}>清空搜索</button> :
        <p>在岗位详情或投递记录中打开「面试练习」，写下回答后就能在这里继续。</p>}
    </div>}
    {visible.map(sheet=><article className="prep-row" key={sheet.jobId}>
      <div className="prep-row-head">
        <div className="prep-row-title"><h3>{sheet.title}</h3>
          <div className="vacancy-meta">{sheet.company}<span className="history-count">已答 {answered(sheet)} / {sheet.questions.length} 题</span></div>
        </div>
        <button type="button" className="prep-link" onClick={()=>{
          if (window.confirm('删除这个岗位的练习题和回答？')) onDelete(sheet.jobId);
        }}>删除练习</button>
      </div>
      <details><summary>继续练习</summary>
        <Editor sheet={sheet} saved saveState={practice.saveState} onSaveInterview={practice.onSaveInterview}/>
      </details>
    </article>)}
  </section>;
}
