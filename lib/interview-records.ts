import {interviewQuestions, type InterviewQuestion} from './interview-questions';

export type InterviewJob = {id:string; title:string; company:string; requirements:string; duties?:string};
export type InterviewSheet = {
  jobId:string;
  title:string;
  company:string;
  questions:(InterviewQuestion & {answer:string})[];
};

export function createSheet(job:InterviewJob, material:string):InterviewSheet {
  const questions=interviewQuestions(job,material).map(item=>({...item,answer:''}));
  return {jobId:job.id,title:job.title,company:job.company,questions};
}

// Keep the wording and evidence together with each answer even after a listing is revised or removed.
export function saveSheet(sheets:InterviewSheet[], next:InterviewSheet) {
  const index=sheets.findIndex(item=>item.jobId===next.jobId);
  if(index<0)return [next,...sheets];
  const result=sheets.slice();
  result[index]=next;
  return result;
}

export function exportSheet(sheet:InterviewSheet) {
  const blocks=sheet.questions.map((q,index)=>[
    (index+1)+'. '+q.question,
    q.source && '招聘原文　'+q.source,
    q.experience && '相关经历　'+q.experience,
    '我的回答\n'+(q.answer.trim() || '（未填写）'),
    '追问　'+q.followUp,
  ].filter(Boolean).join('\n'));
  return [sheet.company+' · '+sheet.title,...blocks].join('\n\n');
}

function entry(raw:unknown) {
  if (!raw || typeof raw!=='object'|| Array.isArray(raw)) throw Error('练习记录无效');
  return raw as Record<string,unknown>;
}

function read(raw:unknown, max:number, required=false) {
  if (typeof raw!=='string'||raw.length>max||(required&&!raw.trim())) throw Error('练习内容无效');
  return raw;
}

export function parseSheets(value:unknown):InterviewSheet[] {
  if (!Array.isArray(value)||value.length>1000) throw Error('练习列表无效');
  const jobs=new Set<string>();
  return value.map(item=>{
    const row=entry(item);
    const jobId=read(row.jobId,300,true);
    if (jobs.has(jobId)) throw Error('重复的练习岗位');
    jobs.add(jobId);
    if (!Array.isArray(row.questions)||!row.questions.length||row.questions.length>8) throw Error('题目数量无效');
    const seen=new Set<string>();
    const questions=row.questions.map(raw=>{
      const q=entry(raw);
      const id=read(q.id,100,true);
      if (seen.has(id)) throw Error('重复的题目');
      seen.add(id);
      return {
        id,topic:read(q.topic,200,true),question:read(q.question,2000,true),source:read(q.source,4000),
        experience:read(q.experience,4000),followUp:read(q.followUp,2000),answer:read(q.answer,2000),
      };
    });
    return {jobId,company:read(row.company,1000),title:read(row.title,1000),questions};
  });
}
