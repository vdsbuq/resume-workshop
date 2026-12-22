import {validApplications,type Application} from './applications';
import {parseSheets,type InterviewSheet} from './interview-records';
import {directions,majors} from './career-directions';

export const careerStorageKey='resume-workshop-career-v1';
export type CareerDraft={
  version:1;
  search?:string;
  showClosed?:boolean;
  favorites?:string[];
  applications?:Application[];
  interviews?:InterviewSheet[];
  direction?:string;
  major?:string;
  step:number;
  company:string;
  jobId:string;
  detailTab?:number;
  material:string;
  states:Record<string,string>;
  completed:Record<string,boolean>;
  notes:Record<string,string>;
};

function record<T>(value:unknown,limit:number,valid:(val:unknown)=>val is T):Record<string,T> {
  if(!value || typeof value!=='object' || Array.isArray(value) || Object.keys(value).length>limit) throw Error('记录无效');
  const result:Record<string,T>={};
  for(const [key,val] of Object.entries(value)){
    if(key.length>100 || ['__proto__','constructor','prototype'].includes(key))throw Error('键无效');
    if(!valid(val))throw Error('值无效');
    result[key]=val;
  }
  return result;
}

function field(value:unknown,max:number) {
  if(typeof value!=='string' || value.length>max) throw Error('字段无效');
  return value;
}

export function parseCareerDraft(v:unknown):CareerDraft{
  if(!v || typeof v!=='object')throw Error('无效备份');
  const d=v as Record<string,unknown>;
  if(d.version!==1 || typeof d.step!=='number' || !Number.isInteger(d.step) || d.step<0 || d.step>5)throw Error('版本或步骤无效');
  const draft:CareerDraft={
    version:1, step:d.step, company:field(d.company,300), jobId:field(d.jobId,300), material:field(d.material,30000),
    states:record(d.states,100,(v):v is string=>typeof v==='string' && ['','已有实践','学过待实践','需要学习'].includes(v)),
    // Each project has a separate saved flag and several progress flags.
    completed:record(d.completed,500,(v):v is boolean=>typeof v==='boolean'),
    notes:record(d.notes,100,(v):v is string=>typeof v==='string' && v.length<=5000),
  };
  if(d.direction!==undefined){
    if(typeof d.direction!=='string'||(d.direction!=='all'&&!directions.some(x=>x.id===d.direction)))throw Error('岗位方向无效');
    draft.direction=d.direction;
  }
  if(d.major!==undefined){
    if(typeof d.major!=='string'||!majors.includes(d.major))throw Error('专业无效');
    draft.major=d.major;
  }
  if(d.detailTab!==undefined){
    if(typeof d.detailTab!=='number'||!Number.isInteger(d.detailTab)||d.detailTab<0||d.detailTab>4)throw Error('岗位栏目无效');
    draft.detailTab=d.detailTab;
  }
  if(d.interviews!==undefined)draft.interviews=parseSheets(d.interviews);
  if(d.applications!==undefined){
    if(!validApplications(d.applications))throw Error('投递记录无效');
    draft.applications=d.applications;
  }
  if(d.search!==undefined)draft.search=field(d.search,500);
  if(d.showClosed!==undefined){
    if(typeof d.showClosed!=='boolean')throw Error('历史筛选无效');
    draft.showClosed=d.showClosed;
  }
  if(d.favorites!==undefined){
    const ids=d.favorites;
    if(!Array.isArray(ids)||ids.length>1000||ids.some(id=>typeof id!=='string'||!id||id.length>300))throw Error('收藏数据无效');
    draft.favorites=[...new Set<string>(ids)];
  }
  return draft;
}
