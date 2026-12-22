export type JobRecord={id:string;title:string;company:string;city:string;published:string;refreshedAt?:string;deadline?:string|number|null;requirements:string;duties:string;url:string;collectedAt:string;source?:string;availability?:string;lastVerifiedAt?:string;lastAttemptAt?:string;syncStatus?:string;changes?:{at:string;label:string;before:string;after:string}[];contentChangedAt?:string};
export type JobFeed={generatedAt:string;jobs:JobRecord[];errors:unknown[];lastRunAt?:string;successfulCount?:number;attemptedCount?:number;addedCount?:number;sources?:Record<string,{attempted:number;successful:number;discoveryErrors:number}>;intervalHours?:number};
import {skillRules} from './career';
const searchSkills = new Map(skillRules.map(skill=>[skill.name.toLowerCase(),skill.pattern]));

export function parseJobFeed(v:unknown):JobFeed{
 if(!v||typeof v!=='object')throw Error('Invalid feed');const d=v as JobFeed;
 if(typeof d.generatedAt!=='string'||!Number.isFinite(Date.parse(d.generatedAt))||!Array.isArray(d.jobs)||d.jobs.length>1000||!Array.isArray(d.errors))throw Error('Invalid feed');
 if (d.sources && Object.values(d.sources).some(row => !row || [row.attempted,row.successful,row.discoveryErrors].some(value => !Number.isInteger(value) || value<0))) throw Error('Invalid source counts');
 for (const count of [d.attemptedCount,d.successfulCount,d.addedCount]) if(count!==undefined&&(!Number.isInteger(count)||count<0))throw Error('Invalid counts');
 const ids=new Set<string>();for(const j of d.jobs){for(const k of ['id','title','company','city','published','requirements','duties','url','collectedAt'] as const)if(typeof j[k]!=='string'||j[k].length>40000)throw Error('Invalid job');if(j.changes!==undefined&&(!Array.isArray(j.changes)||j.changes.length>8||j.changes.some(c=>!c||[c.at,c.label,c.before,c.after].some(v=>typeof v!=='string'))))throw Error('Invalid changes');if(ids.has(j.id))throw Error('Duplicate job');ids.add(j.id);if (j.refreshedAt!==undefined && typeof j.refreshedAt!=='string') throw Error('Invalid refresh date');const u=new URL(j.url);if(u.protocol!=='https:'||!['talent.baidu.com','www.nowcoder.com','www.shixiseng.com'].includes(u.hostname))throw Error('Invalid source');}
 return d;
}
// Mirrors the section boundaries in scripts/shixiseng.py for historical snapshots.
// A heading needs punctuation or its own line. “根据客户要求整理” is a duty.
const requirementTitles = [
  '岗位要求','任职要求','任职资格','职位要求','招聘要求','应聘要求','任职条件','实习要求','岗位条件','资质要求',
  '工作要求','语言要求','专业要求','能力要求','技能要求','基本条件','必备要求','职责要求','任职者要求',
  '实习生要求','人员要求','应聘条件','其他要求','我们希望你','教育背景','要求',
];
const otherTitles = [
  '岗位职责','工作职责','职责描述','工作内容','职位职责','主要职责','福利待遇','其他福利','实习收获',
  '实习安排与待遇','实习待遇','工作时间','工作地点','您可以获得','你将获得',
];
const section = new RegExp(
  '(?:^|(?<=[\\s。！？；;])|(?=【))(?:[一二三四五六七八九十\\d]+[、.．）)]\\s*)?【?(' +
  [...requirementTitles,...otherTitles].join('|') +
  ')[ \\t]*(?:[（(][^）)\\n]{1,60}[）)])?[ \\t]*(?:】[：:]?|[：:]|(?=\\n))', 'g',
);
const summaryField = /^(?:不限|中专|大专|专科|本科|硕士|研究生|博士|(?:每周)?\d(?:[-~至到—]\d)?天(?:\/周)?|(?:实习)?\d{1,2}(?:[-~至到—]\d{1,2})?个月)$/;

export function prepareJob(job:JobRecord):JobRecord {
  const record=recoverRequirements(job);
  return /^省[-－]/.test(record.city)?{...record,city:record.city.slice(2)}:record;
}

export function recoverRequirements(job:JobRecord):JobRecord {
  if (!job.url.startsWith('https://www.shixiseng.com/') || !job.duties) return job;
  const summary = job.requirements.trim();
  if (summary && !summary.normalize('NFKC').replace(/[ \t]/g,'').split(',').every(field=>summaryField.test(field))) return job;

  const text = job.duties.replace(/[\u200b\ufeff]/g,'').replace(/\r\n?/g,'\n');
  const headings = [...text.matchAll(section)];
  const requirements:string[] = [];
  const duties:string[] = [];
  let start = 0;
  headings.forEach((heading,i)=>{
    if (!requirementTitles.includes(heading[1])) return;
    const offset = heading.index! + heading[0].length;
    const end = headings[i+1]?.index ?? text.length;
    const body = text.slice(offset,end).trim();
    if (!body) return;
    duties.push(text.slice(start,heading.index).trim());
    requirements.push(body);
    start = end;
  });
  if (!requirements.length) return job;
  duties.push(text.slice(start).trim());
  return {...job, duties:duties.filter(Boolean).join('\n'), requirements:[summary,...requirements].filter(Boolean).join('\n')};
}

export function deadlineTime(job: JobRecord) {
 const value = job.deadline;
 if (typeof value === 'number' && value > 1e12) return value;
 if (typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)) return Date.parse(value + 'T23:59:59.999+08:00');
 return null;
}

export function verificationOverdue(job: JobRecord, at = Date.now()) {
 const verified = Date.parse(job.lastVerifiedAt || job.collectedAt);
 return job.syncStatus === 'failed' && Number.isFinite(verified) && at - verified > 7*86400000;
}

export function usableJob(job: JobRecord) {
 return usableJobAt(job, Date.now());
}

export function usableJobAt(job: JobRecord, at: number) {
 const deadline = deadlineTime(job);
 return !verificationOverdue(job, at) && !['closed','unavailable'].includes(job.availability || '') && (deadline === null || at <= deadline);
}

export function jobSearch(query:string) {
  if(!query.trim())return (_job:JobRecord)=>true;
  const terms=query.trim().toLowerCase().split(/\s+/).map(term=>({
    term,skill:searchSkills.get(term),
    word:/^[a-z][a-z0-9]*$/.test(term)?new RegExp('\\b'+term+'\\b'):null,
  }));
  return (job:JobRecord)=>{
    const text=[job.title,job.company,job.city,job.requirements].join('\n').toLowerCase();
    return terms.every(({term,skill,word})=>skill?.test(text) || (word?word.test(text):text.includes(term)));
  };
}

export function matchesSearch(job: JobRecord, query: string) {
  return jobSearch(query)(job);
}

export function sourceDate(job: JobRecord) {
 return job.refreshedAt || job.published || '';
}
