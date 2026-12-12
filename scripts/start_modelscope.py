"""Run Next.js with a local job snapshot and a single periodic refresh worker."""

import datetime
import json
import os
from pathlib import Path
import shutil
import signal
import subprocess
import sys
import time


ROOT = Path(__file__).resolve().parents[1]
SNAPSHOT = ROOT / "data/jobs.json"
SAVED = Path("/mnt/workspace/resume-workshop/jobs.json")
INTERVAL = 6 * 3600


def snapshot_time(path):
    try:
        feed = json.loads(path.read_text(encoding="utf-8-sig"))
        if not isinstance(feed.get("jobs"), list) or not feed["jobs"]:
            return 0
        return datetime.datetime.fromisoformat(feed["generatedAt"]).timestamp()
    except (OSError, ValueError, TypeError, KeyError, AttributeError, OverflowError):
        return 0


def copy_snapshot(source, target):
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = target.with_suffix(".copy")
        shutil.copyfile(source, temporary)
        temporary.replace(target)
    except OSError as error:
        print(f"无法复制岗位快照，继续使用容器现有数据。{error}", flush=True)


def main():
    if snapshot_time(SAVED) > snapshot_time(SNAPSHOT):
        copy_snapshot(SAVED, SNAPSHOT)
    delay = max(0, min(INTERVAL, snapshot_time(SNAPSHOT) + INTERVAL - time.time()))
    server = subprocess.Popen(
        ["node", "node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "7860"],
        cwd=ROOT,
        env={**os.environ, "JOBS_SOURCE": "local"},
    )
    worker = None

    def stop(*_):
        if worker and worker.poll() is None:
            worker.terminate()
        if server.poll() is None:
            server.terminate()

    signal.signal(signal.SIGTERM, stop)
    signal.signal(signal.SIGINT, stop)
    while server.poll() is None:
        try:
            return server.wait(timeout=delay)
        except subprocess.TimeoutExpired:
            pass
        started = time.monotonic()
        try:
            worker = subprocess.Popen(
                [sys.executable, "-u", "scripts/collect_jobs.py"], cwd=ROOT,
                env={"PATH": os.environ["PATH"], "PYTHONDONTWRITEBYTECODE": "1", "PYTHONUTF8": "1"},
            )
            if worker.wait(timeout=1100) == 0:
                if SAVED.parent.parent.is_dir():
                    copy_snapshot(SNAPSHOT, SAVED)
            else:
                print("本轮采集未完成，保留上一份岗位快照。", flush=True)
        except subprocess.TimeoutExpired:
            worker.kill()
            worker.wait()
            print("本轮采集已超时。", flush=True)
        except OSError as error:
            print(f"岗位采集启动失败。{error}", flush=True)
        delay = max(0, INTERVAL - (time.monotonic() - started))
    return server.returncode


if __name__ == "__main__":
    sys.exit(main())
