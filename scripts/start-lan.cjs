const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const { networkInterfaces } = require('node:os');

const virtualAdapter = /vpn|proxy|clash|tailscale|zerotier|wireguard|wintun|vmnet|vmware|virtual|vEthernet|vbox|hyper-v|docker|wsl|loopback|^(tun|tap|utun|wg|br-)|虚拟|隧道|代理/i;
const privateIPv4 = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

function lanAddresses(interfaces) {
  const candidates = [];
  for (const [name, entries] of Object.entries(interfaces)) {
    if (virtualAdapter.test(name)) continue;
    for (const { family, address, internal } of entries ?? []) {
      if (family === 'IPv4' && !internal && privateIPv4.test(address)) {
        candidates.push({ name, address });
      }
    }
  }
  return candidates;
}

function main() {
  const candidates = lanAddresses(networkInterfaces());
  if (!candidates.length) {
    console.error('未找到可用的局域网 IPv4 地址。请先连接 Wi-Fi 或有线网络。');
    return 1;
  }

  const requested = process.argv[2];
  const selected = requested
    ? candidates.find(item => item.address === requested)
    : candidates.length === 1 ? candidates[0] : undefined;
  if (!selected) {
    console.log('请使用与同学连接同一网络的网卡地址。');
    for (const { name, address } of candidates) {
      console.log(`${name}   pnpm start:lan ${address}`);
    }
    return requested === '--list' ? 0 : 1;
  }

  if (!existsSync('.next/BUILD_ID')) {
    console.error('请先运行 pnpm build。');
    return 1;
  }
  const port = process.env.PORT || '3000';
  console.log(`${selected.name}   http://${selected.address}:${port}/career`);
  console.log('仅限可信局域网演示。HTTP 未加密，请使用示例数据，勿输入口令或个人信息。');
  const result = spawnSync(process.execPath, [
    require.resolve('next/dist/bin/next'), 'start', '--hostname', selected.address, '--port', port,
  ], { stdio: 'inherit', env: { ...process.env, JOBS_SOURCE: 'local' } });
  if (result.error) console.error(result.error.message);
  return result.status ?? 1;
}

if (require.main === module) process.exitCode = main();
module.exports = { lanAddresses };
