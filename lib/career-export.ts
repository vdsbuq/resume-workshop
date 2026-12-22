import type {PracticePlan} from './practice-plans';

type Plan = Pick<PracticePlan, 'name' | 'project' | 'steps' | 'deliverables'> &
  Partial<Pick<PracticePlan, 'saved' | 'evidence'>>;

type PracticeExport = {
  direction: string;
  major: string;
  jobs: {title:string; url:string}[];
  plans: Plan[];
  states: Record<string,string>;
  completed: Record<string,boolean>;
  notes: Record<string,string>;
  resources: Record<string,{title:string; url:string}[]>;
};

export function exportPracticePlan(input:PracticeExport) {
  const {plans, states, completed, notes, resources} = input;
  const blocks = ['当前方向：'+input.direction, '专业背景：'+input.major];
  // Older callers supplied a shared list of jobs instead of per-project evidence.
  if (input.jobs.length && plans.every(p=>p.evidence===undefined && !p.saved)) {
    blocks.push('对照岗位：\n'+input.jobs.map(j=>j.title+' '+j.url).join('\n'));
  }
  for (const plan of plans) {
    const {name, project, steps, deliverables, saved, evidence} = plan;
    const status = states[name];
    const lines = [project, [name, saved && '自选练习', status].filter(Boolean).join(' · ')];
    if (evidence?.length) {
      const jobs = new Map(evidence.map(item=>[item.job.id,item.job]));
      lines.push('当前提及该技能的岗位：', ...[...jobs.values()].map(job=>job.company+' · '+job.title+' '+job.url));
    }
    lines.push(...steps.map((step,i)=>(completed[name+':'+i]?'[已完成] ':'[待完成] ')+step));
    lines.push('预期成果：'+deliverables,'我的实践记录与作品链接：',notes[name]?.trim() || '暂未记录');
    if (resources[name]?.length) {
      lines.push('学习资源：',...resources[name].map(r=>r.title+' '+r.url));
    }
    blocks.push(lines.join('\n'));
  }
  blocks.push('完成状态为个人记录，不代表能力认证。');
  return blocks.join('\n\n');
}
