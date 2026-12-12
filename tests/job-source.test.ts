import assert from 'node:assert/strict';
import test from 'node:test';
import { GET } from '../app/api/jobs/route';
import snapshot from '../data/jobs.json';
import { lanAddresses } from '../scripts/start-lan.cjs';

test('岗位接口默认在本机读取，文件缺失时也不尝试外部网络', async context => {
  const previous = process.env.JOBS_SOURCE;
  context.after(() => {
    if (previous === undefined) delete process.env.JOBS_SOURCE;
    else process.env.JOBS_SOURCE = previous;
  });
  delete process.env.JOBS_SOURCE;
  const fetchMock = context.mock.method(globalThis, 'fetch', async () => Response.json(snapshot));
  const response = await GET();
  assert.equal((await response.json()).delivery, 'local');
  assert.equal(response.headers.get('cache-control'), 'no-store');

  const root = process.cwd();
  context.mock.method(process, 'cwd', () => `${root}/tests`);
  const fallback = await (await GET()).json();
  assert.equal(fallback.delivery, 'fallback');
  assert.ok(fallback.warning);
  assert.equal(fallback.jobs.length, snapshot.jobs.length);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('显式选择 GitHub 时读取线上数据，损坏响应使用构建快照', async context => {
  const previous = process.env.JOBS_SOURCE;
  context.after(() => {
    if (previous === undefined) delete process.env.JOBS_SOURCE;
    else process.env.JOBS_SOURCE = previous;
  });
  process.env.JOBS_SOURCE = 'github';
  const fetchMock = context.mock.method(globalThis, 'fetch', async () => Response.json(snapshot));
  const response = await GET();
  assert.equal((await response.json()).delivery, 'remote');
  assert.match(response.headers.get('cache-control') ?? '', /s-maxage=300/);
  fetchMock.mock.mockImplementation(async () => Response.json({ jobs: [] }));
  const fallback = await (await GET()).json();
  assert.equal(fallback.delivery, 'fallback');
  assert.equal(fallback.generatedAt, snapshot.generatedAt);
});

test('局域网地址排除回环、公网、代理和常见虚拟网卡', () => {
  const ip = (address: string, internal = false) => ({ address, family: 'IPv4', internal });
  assert.deepEqual(lanAddresses({
    WLAN: [ip('192.168.1.28'), ip('198.18.0.1')],
    Ethernet: [ip('10.0.0.8'), ip('172.31.1.2'), ip('172.32.1.2'), ip('172.15.0.8')],
    lo: [ip('127.0.0.1', true), ip('10.0.0.1', true)],
    'vEthernet (WSL)': [ip('172.29.0.1')],
    utun0: [ip('10.100.0.1')],
    'Clash VPN': [ip('192.168.2.3')],
    'VMware Network Adapter VMnet1': [ip('192.168.66.1')],
  }), [
    { name: 'WLAN', address: '192.168.1.28' },
    { name: 'Ethernet', address: '10.0.0.8' },
    { name: 'Ethernet', address: '172.31.1.2' },
  ]);
});
