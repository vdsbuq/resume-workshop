import { readFile } from 'node:fs/promises';
import snapshot from '@/data/jobs.json';
import { parseJobFeed } from '@/lib/job-feed';

export const dynamic = 'force-dynamic';

async function readGitHubFeed() {
  const response = await fetch(
    'https://raw.githubusercontent.com/vdsbuq/resume-workshop/main/data/jobs.json',
    { cache: 'no-store', signal: AbortSignal.timeout(10000) },
  );
  if (!response.ok) throw Error('Feed unavailable');
  const text = await response.text();
  if (text.length > 4000000) throw Error('Feed too large');
  return text;
}

export async function GET() {
  const remote = process.env.JOBS_SOURCE === 'github';
  try {
    const text = remote
      ? await readGitHubFeed()
      : await readFile(`${process.cwd()}/data/jobs.json`, 'utf8');
    const feed = parseJobFeed(JSON.parse(text));
    return Response.json(
      { ...feed, delivery: remote ? 'remote' : 'local' },
      { headers: { 'Cache-Control': remote ? 'public, max-age=60, s-maxage=300' : 'no-store' } },
    );
  } catch {
    const warning = remote
      ? '暂时无法获取线上岗位，当前显示发布时的数据。'
      : '暂时无法读取岗位文件，当前显示构建时的数据。';
    return Response.json(
      { ...snapshot, delivery: 'fallback', warning },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
