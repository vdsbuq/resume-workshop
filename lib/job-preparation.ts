import type {JobRecord} from './job-feed';

export type Availability = {city:string; days:string; months:string};
export const emptyAvailability:Availability = {city:'',days:'',months:''};
export function clauses(text:string) {
  return text.replace(/<[^>]+>/g,' ').split(/[，,；;。\n]+/).map(line=>line.trim()).filter(Boolean);
}
export function preference(line:string) {return /优先|加分|更佳|更好|最好/.test(line);}

function normalizeTime(line:string) {
  const digits = '零一二三四五六七八九';
  return line.normalize('NFKC').replace(/\s/g,'').replace(/[~～—–‑‐−至到](?=[\d一二两三四五六七八九十])/g,'-')
    .replace(/一周/g,'每周').replace(/半年/g,'6个月').replace(/两/g,'二')
    .replace(/十([一二三四五六七八九])?/g,(_,ones)=>String(10+(ones?digits.indexOf(ones):0)))
    .replace(/[一二三四五六七八九](?=天|个|工作日|日\/周|-)/g,n=>String(digits.indexOf(n)));
}

// Each expression captures the lower and optional upper end of a time range.
const weekly = /(?:每周|每星期|1周)[^\d]{0,14}(\d+)(?:(?:天|个?工作日)?-(\d+))?(?:天|个?工作日)/;
const perWeek = /(\d+)(?:(?:天|个?工作日|日)?-(\d+))?(?:天|个?工作日|日)\/(?:每?周|星期)/;
const duration = /(\d+)(?:(?:个?月)?-(\d+))?个?月/;

function timeBound(line:string, unit:'days'|'months') {
  const text=normalizeTime(line);
  const match=unit==='days' ? weekly.exec(text) ?? perWeek.exec(text) : duration.exec(text);
  if(!match) return;
  if(unit==='months') {
    const before=text.slice(0,match.index), after=text.slice(match.index+match[0].length);
    if(!/(?:实习|持续|至少|不少于|最少|任职时间|在岗|工作周期|连续|时长)[^\d]{0,12}$/.test(before)
       && !/^(?:及?以上)?(?:长期|带薪)?实习/.test(after) && !(before==='' && match[0].includes('个月'))) return;
    if(/(?:实习期满|提供.{0,10}证明|实习补贴|实习经验|实习经历)/.test(text)) return;
  }
  const lower=Number(match[1]),upper=Number(match[2]??match[1]);
  // A preference in parentheses may follow a binding minimum.
  const condition=text.replace(/\([^()]*\)/g,part=>preference(part)&&!part.includes(match[0])?'':part);
  if(!lower || upper<lower || (unit==='days' && upper>7) || preference(condition) ||
      /以内|最多|最长|不超过|不多于|以下|或|至多|小于|≤|</.test(condition)) return null;
  return lower + (/大于|超过|>/.test(condition) && !/>=/.test(condition) ? 1 : 0);
}

export function scheduleMatch(job:JobRecord, options:Availability) {
  const evidence:string[]=[];
  let unknown=false, conflict=false;
  if(options.city.trim()){
    evidence.push('地点：'+(job.city||'未注明'));
    if(!job.city||/不限|全国|远程/.test(job.city)) unknown=true;
    else if(!job.city.includes(options.city.trim().replace(/市$/,''))) conflict=true;
  }
  const lines=clauses(job.requirements+'\n'+job.duties);
  for(const unit of ['days','months'] as const){
    if(!options[unit])continue;
    const available=Number(options[unit]);
    const bounds:number[]=[];
    for(const line of lines){
      const minimum=timeBound(line,unit);
      if(minimum===undefined)continue;
      evidence.push(line);
      if(minimum!==null)bounds.push(minimum);
    }
    // The summary and detailed description sometimes disagree about attendance.
    if(!bounds.length)unknown=true;
    else if(available<Math.min(...bounds))conflict=true;
    else if(available<Math.max(...bounds))unknown=true;
  }
  return {status:conflict?'条件冲突':unknown?'需要确认':'条件合适',evidence:[...new Set(evidence)]};
}
