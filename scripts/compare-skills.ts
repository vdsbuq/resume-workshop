/**
 * Compare two internship directions using the same rules as the career page.
 * A saved snapshot is evaluated at acquisition time so deadlines stay reproducible.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseJobFeed, prepareJob } from '../lib/job-feed';
import { demandCsv, demandReport, groupVacancies } from '../lib/skill-demand';

const example = 'e7493bcf3576b8536d2a230199033cc3f7d84b2d';
const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--example')) {
  throw new Error('用法：pnpm exec tsx scripts/compare-skills.ts [--example]');
}

function loadSnapshot() {
  if (!args.length) return readFileSync(join(process.cwd(), 'data', 'jobs.json'), 'utf8');
  try {
    return execFileSync('git', ['show', example + ':data/jobs.json'], {
      encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch {
    throw new Error('示例需要完整的Git提交历史。下载ZIP的同学可去掉 --example 比较随包岗位。');
  }
}

const feed = parseJobFeed(JSON.parse(loadSnapshot()));
const groups = groupVacancies(feed.jobs.map(prepareJob), false, Date.parse(feed.generatedAt));
const report = demandReport(groups, 'data', 'product');
const [data, product] = report.cohorts;
console.error('数据时间（UTC）', feed.generatedAt);
console.error('数据分析实习 %d 个岗位，产品实习 %d 个岗位', data.size, product.size);
if (!report.rows.length) {
  console.error('本次数据没有可统计的技能，请检查岗位来源与统计范围。');
} else {
  process.stdout.write(demandCsv(report, '已排除待核实岗位', feed.generatedAt));
}
