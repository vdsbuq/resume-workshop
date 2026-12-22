import {skillRules} from './career';
import type {JobRecord} from './job-feed';

export type PracticeNeed = typeof skillRules[number] & {
  evidence: {text:string; job:JobRecord}[];
};
export type PracticePlan = PracticeNeed & {saved:boolean};

export function practiceKey(name:string) {
  return 'project:' + name;
}

export function needsPractice(status?:string) {
  return status === '需要学习' || status === '学过待实践';
}

// A student's saved projects survive changes of job, skill status and résumé.
// Only current job matches can contribute recruitment evidence.
export function buildPracticePlans(
  needs:PracticeNeed[], states:Record<string,string>, completed:Record<string,boolean>,
):PracticePlan[] {
  const matches = new Map(needs.map(need => [need.name, need]));
  const plans:PracticePlan[] = [];
  for (const rule of skillRules) {
    const match = matches.get(rule.name);
    const saved = !!completed[practiceKey(rule.name)];
    if (saved || (match && needsPractice(states[rule.name]))) {
      plans.push({...rule, saved, evidence:match?.evidence ?? []});
    }
  }
  return plans;
}
