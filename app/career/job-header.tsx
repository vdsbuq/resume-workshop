import {ArrowLeft,Bookmark,ExternalLink,MapPin} from 'lucide-react';
import {usableJob,type JobRecord} from '@/lib/job-feed';
import {VacancyDate} from './job-directory';

type Props={
  job:JobRecord;
  saved:boolean;
  applied:boolean;
  onBack:()=>void;
  onSave:()=>void;
  onCompare:()=>void;
  onRecord:()=>void;
  onAssess:()=>void;
};

export default function JobHeader({job,saved,applied,onBack,onSave,onCompare,onRecord,onAssess}:Props) {
  const available=usableJob(job);
  return <>
    <div className="role-shortcuts">
      <button type="button" onClick={onBack} aria-label="← 返回岗位列表"><ArrowLeft size={17}/>返回岗位列表</button>
      <a href={job.url} target="_blank" rel="noreferrer">招聘原文<ExternalLink size={15}/></a>
    </div>
    <header className="role-header">
      <div>
        <h1>{job.title.replace(/[（(]J\d+[）)]$/, '')}</h1>
        <div className="role-meta">
          <strong>{job.company}</strong>
          {job.city && <span><MapPin size={16} aria-hidden/>{job.city}</span>}
          <VacancyDate job={job}/>
        </div>
      </div>
      <div className="role-actions">
        <button type="button" aria-pressed={saved} className="role-save" onClick={onSave}>
          <Bookmark size={17} fill={saved?'currentColor':'none'}/>{saved?'已收藏':'收藏岗位'}
        </button>
        {saved && <button type="button" className="role-save" onClick={onCompare}>去对比</button>}
        <button type="button" className="career-secondary" onClick={onRecord}>{applied?'查看投递记录':'记录投递'}</button>
        {available && <button type="button" className="career-primary" aria-label="用我的经历对照这个岗位" onClick={onAssess}>对照我的经历</button>}
      </div>
    </header>
    {!available ? <p className="listing-alert">此岗位已转入历史记录，投递前请核实招聘状态。</p> :
      job.syncStatus==='failed' && <p className="listing-alert">最近一次核查未成功，请先查看招聘原文。</p>}
  </>;
}
