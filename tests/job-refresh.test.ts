import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {selectJobFeed, watchJobFeed, type FeedView} from '../lib/job-refresh';

const current = {generatedAt: '2026-12-22T02:00:00Z', jobs: [], errors: []};

test('较旧的部署备份或正常响应均不能覆盖现有岗位，时间按实际时区比较', () => {
  const older = {...current, generatedAt: '2026-12-22T09:59:00+08:00'};
  for (const feed of [older, {...older, warning: '正在显示发布时的数据。'}]) {
    const result = selectJobFeed(current, feed);
    assert.equal(result.feedData, current);
    assert.match(result.feedMessage, /较旧/);
  }
});

test('新数据到达后解除警告，同一份快照仍能提示备份状态', () => {
  const fallback = selectJobFeed(current, {...current, warning: '正在显示备份。'});
  assert.equal(fallback.feedMessage, '正在显示备份。');
  const fresh = {...current, generatedAt: '2026-12-22T03:00:00Z'};
  assert.deepEqual(selectJobFeed(fallback.feedData, fresh), {feedData: fresh, feedMessage: ''});
});

test('手动重读取消上次请求，迟到的响应不能改变新数据或加载状态', async () => {
  let view: FeedView = {feedData: current, feedMessage: ''};
  const update = (change: (previous: FeedView) => FeedView) => { view = change(view); };
  const states: boolean[] = [];
  let signal: AbortSignal | undefined;
  let complete!: (r: Response) => void;
  const stop = watchJobFeed(update, busy => states.push(busy), (_, init) => {
    signal = init?.signal ?? undefined;
    return new Promise<Response>(resolve => { complete = resolve; });
  });
  stop();
  assert.ok(signal?.aborted);
  const fresh = {...current, generatedAt: '2026-12-22T04:00:00Z'};
  const stopNext = watchJobFeed(update, busy => states.push(busy), async () => Response.json(fresh));
  try {
    await setImmediate();
    complete(Response.json(current));
    await setImmediate();
    assert.deepEqual(view, {feedData: fresh, feedMessage: ''});
    assert.deepEqual(states, [true, true, false]);
  } finally {
    stopNext();
  }
});

test('响应无效或服务异常时保留原有岗位，并允许再次读取', async () => {
  for (const response of [Response.json({generatedAt: 'invalid'}), new Response(null, {status: 503})]) {
    let view: FeedView = {feedData: current, feedMessage: ''};
    let busy = false;
    const stop = watchJobFeed(change => { view = change(view); }, next => {busy = next;}, async () => response);
    try {
      await setImmediate();
      assert.equal(view.feedData, current);
      assert.match(view.feedMessage, /保留当前版本/);
      assert.equal(busy, false);
    } finally {
      stop();
    }
  }
});
