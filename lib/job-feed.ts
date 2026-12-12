export type JobRecord={id:string;title:string;company:string;city:string;published:string;refreshedAt?:string;deadline?:string|number|null;requirements:string;duties:string;url:string;collectedAt:string;source?:string;availability?:string;lastVerifiedAt?:string;lastAttemptAt?:string;syncStatus?:string;changes?:{at:string;label:string;before:string;after:string}[];contentChangedAt?:string};
export type JobFeed={generatedAt:string;jobs:JobRecord[];errors:unknown[];lastRunAt?:string;successfulCount?:number;attemptedCount?:number;addedCount?:number;sources?:Record<string,{attempted:number;successful:number;discoveryErrors:number}>;intervalHours?:number};
export function parseJobFeed(v:unknown):JobFeed{
 if(!v||typeof v!=='object')throw Error('Invalid feed');const d=v as JobFeed;
 if(typeof d.generatedAt!=='string'||!Number.isFinite(Date.parse(d.generatedAt))||!Array.isArray(d.jobs)||d.jobs.length>1000||!Array.isArray(d.errors))throw Error('Invalid feed');
 if (d.sources && Object.values(d.sources).some(row => !row || [row.attempted,row.successful,row.discoveryErrors].some(value => !Number.isInteger(value) || value<0))) throw Error('Invalid source counts');
 for (const count of [d.attemptedCount,d.successfulCount,d.addedCount]) if(count!==undefined&&(!Number.isInteger(count)||count<0))throw Error('Invalid counts');
 const ids=new Set<string>();for(const j of d.jobs){for(const k of ['id','title','company','city','published','requirements','duties','url','collectedAt'] as const)if(typeof j[k]!=='string'||j[k].length>40000)throw Error('Invalid job');if(j.changes!==undefined&&(!Array.isArray(j.changes)||j.changes.length>8||j.changes.some(c=>!c||[c.at,c.label,c.before,c.after].some(v=>typeof v!=='string'))))throw Error('Invalid changes');if(ids.has(j.id))throw Error('Duplicate job');ids.add(j.id);if (j.refreshedAt!==undefined && typeof j.refreshedAt!=='string') throw Error('Invalid refresh date');const u=new URL(j.url);if(u.protocol!=='https:'||!['talent.baidu.com','www.nowcoder.com','www.shixiseng.com'].includes(u.hostname))throw Error('Invalid source');}
 return d;
}
export function deadlineTime(job: JobRecord) {
 const value = job.deadline;
 if (typeof value === 'number' && value > 1e12) return value;
 if (typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value)) return Date.parse(value + 'T23:59:59.999+08:00');
 return null;
}

export function verificationOverdue(job: JobRecord) {
 const verified = Date.parse(job.lastVerifiedAt || job.collectedAt);
 return job.syncStatus === 'failed' && Number.isFinite(verified) && Date.now() - verified > 7*86400000;
}

export function usableJob(job: JobRecord) {
 const deadline = deadlineTime(job);
 return !verificationOverdue(job) && !['closed','unavailable'].includes(job.availability || '') && (deadline === null || Date.now() <= deadline);
}

export function matchesSearch(job: JobRecord, query: string) {
 const terms = query.trim().toLowerCase().split(/\s+/);
 const text = [job.title,job.company,job.city].join(' ').toLowerCase();
 return terms.every(term => text.includes(term));
}

export function sourceDate(job: JobRecord) {
 return job.refreshedAt || job.published || '';
}
