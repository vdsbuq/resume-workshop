"""Build a deployment ZIP from the explicit file list shared with Docker."""

from io import BytesIO
import json
from pathlib import Path
import re
import zipfile


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "output/resume-workshop-modelscope.zip"
SECRET = re.compile(
    rb"""(?:BEGIN (?:RSA |OPENSSH |EC )?PRIVATE KEY|sk-[a-zA-Z0-9_-]{24,}|gh[pousr]_[a-zA-Z0-9]{30,}"""
    rb"""|(?:DEEPSEEK_API_KEY|DEMO_PASSWORD|MODELSCOPE_API_TOKEN)\s*=\s*["']?\S{5,})"""
)


def build_package():
    entries = (ROOT / ".dockerignore").read_text(encoding="utf-8").splitlines()
    if entries[0] != "**":
        raise ValueError("Docker 构建上下文应默认排除所有文件。")
    for folder in ("app", "lib"):
        for source in (ROOT / folder).rglob("*"):
            if source.suffix in {".css", ".ts", ".tsx"} and source.is_file():
                name = source.relative_to(ROOT).as_posix()
                if "!" + name not in entries:
                    raise ValueError(f"发现未列入 .dockerignore 白名单的源码，请先核对 {name}")
    package = BytesIO()
    with zipfile.ZipFile(package, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for line in entries[1:]:
            name = line.removeprefix("!")
            source = ROOT / name
            if not line.startswith("!") or not source.is_file() or source.resolve().relative_to(ROOT).as_posix() != name:
                raise ValueError(f"无效的文件清单条目 {line}")
            if name != ".dockerignore" and any(part.startswith(".") for part in source.relative_to(ROOT).parts):
                raise ValueError(f"打包清单含隐藏文件 {name}")
            content = source.read_bytes()
            if SECRET.search(content):
                raise ValueError(f"疑似凭据，已停止打包。请检查 {name}")
            if name == "data/jobs.json":
                feed = json.loads(content.decode("utf-8-sig"))
                if not feed["jobs"]:
                    raise ValueError("岗位快照为空。")
            archive.writestr(name, content)
    with zipfile.ZipFile(package) as check:
        if check.testzip() is not None:
            raise ValueError("压缩包校验失败。")
    return package.getvalue()


if __name__ == "__main__":
    payload = build_package()
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_bytes(payload)
    print(f"已生成 {OUTPUT}（{len(payload):,} 字节）")
