import {requirementEvidence, skillRules} from './career';
import {classifyDirection, directionLabel} from './career-directions';
import {usableJobAt, type JobRecord} from './job-feed';

export type Evidence = {job:JobRecord; text:string};
export type Frequency = {postings:Evidence[]; companies:number; share:number|null};

// The denominator includes vacancies with no recognized skill.
export function groupVacancies(jobs:JobRecord[], includePending=false, at=Date.now()) {
  const groups = new Map<string, JobRecord[]>([['all', []]]);
  const seen = new Set<string>();
  for (const job of jobs) {
    if (seen.has(job.id) || !usableJobAt(job, at) || (!includePending && job.syncStatus==='failed')) continue;
    seen.add(job.id);
    groups.get('all')!.push(job);
    const id = classifyDirection(job.title) || 'other';
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(job);
  }
  return groups;
}

function frequency(jobs:JobRecord[], pattern:RegExp):Frequency {
  const postings:Evidence[] = [];
  const companies = new Set<string>();
  for (const job of jobs) {
    if (!pattern.test(job.requirements)) continue;
    const text = requirementEvidence(job.requirements, pattern)[0];
    if (!text) continue;
    postings.push({job, text});
    if (job.company.trim()) companies.add(job.company.trim());
  }
  return {postings, companies:companies.size, share:jobs.length ? postings.length/jobs.length : null};
}

export function demandReport(groups:Map<string,JobRecord[]>, main:string, compare:string) {
  const cohorts = [main, compare].filter((id,i)=>id && (!i || id!==main)).map(id=>{
    const jobs = groups.get(id) ?? [];
    return {id, jobs, label:directionLabel(id), size:jobs.length};
  });
  const rows = skillRules.map(({name,project,pattern})=>({
    name, project, values:cohorts.map(group=>frequency(group.jobs, pattern)),
  })).filter(row=>row.values.some(v=>v.postings.length))
    .sort((a,b)=>b.values[0].postings.length-a.values[0].postings.length ||
      (b.values[1]?.postings.length ?? 0)-(a.values[1]?.postings.length ?? 0));
  return {cohorts, rows};
}

export function percent(share:number|null) {
  return share===null ? '—' : Number((share*100).toFixed(1))+'%';
}

function csvField(raw:string) {
  const value=raw.replace(/[\r\n\t]/g,' ').replaceAll('"','""');
  return '"'+(/^\s*[=+@-]/.test(value)?"'":'')+value+'"';
}

export function demandCsv(report:ReturnType<typeof demandReport>,scope='',generatedAt='') {
  const lines = ['岗位方向,统计岗位数,技能,提及岗位数,提及企业数,岗位提及率,筛选条件,数据更新时间'];
  for (const row of report.rows) {
    row.values.forEach((value,i)=>{
      const {label,size} = report.cohorts[i];
      lines.push([label,size,row.name,value.postings.length,value.companies,percent(value.share),
        csvField(scope || '不限'),csvField(generatedAt)].join(','));
    });
  }
  return '\uFEFF'+lines.join('\r\n');
}
