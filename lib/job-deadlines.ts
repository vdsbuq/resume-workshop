import {deadlineTime, type JobRecord} from './job-feed';

const day = 86400000;
const chinaOffset = 8 * 3600000;
const localDay = (time:number) => Math.floor((time + chinaOffset) / day);

// Some sources supply dates a century ahead for listings with no stated end.
export function closingTime(job:JobRecord, now=Date.now()) {
  const time = deadlineTime(job);
  if (time === null || !Number.isFinite(time) || time > now + 3652 * day) return null;
  return time;
}

export function deadlineInfo(job:JobRecord, now=Date.now()) {
  const time = closingTime(job, now);
  if (time === null) return null;
  const iso = new Date(time + chinaOffset).toISOString();
  const date = iso.slice(0,10);
  const clock = iso.slice(11,16);
  const days = localDay(time) - localDay(now);
  const expired = time < now;
  const relative = expired ? '已截止' : days === 0 ? '今天截止' : days === 1 ? '明天截止' :
    days <= 7 ? days+'天后截止' : '';
  const precise = typeof job.deadline==='number' && clock!=='23:59';
  return {
    time, dateTime:precise ? new Date(time).toISOString() : date, days, expired, relative,
    label:date.replaceAll('-','/') + (precise ? ' '+clock : ''),
  };
}

export function compareClosing(a:JobRecord,b:JobRecord,now=Date.now()) {
  const left = closingTime(a,now), right = closingTime(b,now);
  if (left === null || right === null) return Number(left === null) - Number(right === null);
  return left - right;
}
