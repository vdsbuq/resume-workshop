import {parseJobFeed, type JobFeed} from './job-feed';

export type FeedView = {feedData: JobFeed; feedMessage: string};

export function selectJobFeed(current: JobFeed, incoming: JobFeed & {warning?: unknown}): FeedView {
  // A successful HTTP response can still contain the deployment's older snapshot.
  if (Date.parse(incoming.generatedAt) < Date.parse(current.generatedAt)) {
    return {feedData: current, feedMessage: '本次读取的岗位库较旧，已保留当前版本。'};
  }
  return {
    feedData: incoming,
    feedMessage: typeof incoming.warning === 'string' ? incoming.warning : '',
  };
}

export function watchJobFeed(
  update: (change: (current: FeedView) => FeedView) => void,
  setRefreshing: (busy: boolean) => void,
  request = fetch,
) {
  let stopped = false;
  let pending: AbortController | undefined;

  async function refresh() {
    if (pending || stopped) return;
    const controller = new AbortController();
    pending = controller;
    setRefreshing(true);
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await request('/api/jobs', {cache: 'no-store', signal: controller.signal});
      if (!response.ok) throw Error('Feed unavailable');
      const feed = parseJobFeed(await response.json());
      if (!stopped) update(({feedData}) => selectJobFeed(feedData, feed));
    } catch {
      if (!stopped) {
        const message = controller.signal.aborted ? '读取岗位库超时' : '暂时无法读取岗位库';
        update(({feedData}) => ({feedData, feedMessage: message + '，已保留当前版本。'}));
      }
    } finally {
      clearTimeout(timeout);
      pending = undefined;
      if (!stopped) setRefreshing(false);
    }
  }

  void refresh();
  const timer = setInterval(refresh, 300000);
  return () => {
    stopped = true;
    clearInterval(timer);
    pending?.abort();
  };
}
