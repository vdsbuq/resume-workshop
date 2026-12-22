"""Parse the public HTML on 实习僧. The collector handles HTTP and robots.txt."""

import datetime
import html
import re
import urllib.parse


HOST = "www.shixiseng.com"
BASE = "https://" + HOST
CHINA_TIME = datetime.timezone(datetime.timedelta(hours=8))
JOB_PATH = r"/intern/(inn_[a-z0-9]+)"
JOB_LINK = re.compile(
    r"""<a\b[^>]*?\shref=["'](?:https://www\.shixiseng\.com)?"""
    + JOB_PATH + r"""(?:[?#][^"']*)?["']""", re.I
)


def search_url(keyword):
    return BASE + "/interns?" + urllib.parse.urlencode({"keyword": keyword})


def public_html(page):
    return re.sub(r"<!--.*?-->|<(script|style)\b[^>]*>.*?</\1\s*>", "", page, flags=re.I | re.S)


def discover_links(page):
    ids = dict.fromkeys(JOB_LINK.findall(public_html(page)))
    if not ids:
        raise ValueError("No public internship links found on Shixiseng")
    return [BASE + "/intern/" + job_id for job_id in ids]


def plain_text(fragment):
    fragment = re.sub(r"<(?:br\b|/(?:p|div|li)\b)[^>]*>", "\n", fragment, flags=re.I)
    text = html.unescape(re.sub(r"<[^>]*>", "", fragment))
    return "\n".join(" ".join(line.split()) for line in text.splitlines() if line.strip())


SECTION = re.compile(
    r"(?:^|(?<=[\s。！？；;])|(?=【))(?:[一二三四五六七八九十\d]+[、.．）)]\s*)?【?"
    r"(?:(?P<standard>岗位要求|任职要求|任职资格|职位要求|招聘要求|应聘要求|任职条件|实习要求|岗位条件|资质要求)"
    r"|(?P<extra>工作要求|语言要求|专业要求|能力要求|技能要求|基本条件|必备要求|职责要求|任职者要求|"
    r"实习生要求|人员要求|应聘条件|其他要求|我们希望你|教育背景|要求)"
    r"|(?P<other>岗位职责|工作职责|职责描述|工作内容|职位职责|主要职责|福利待遇|其他福利|实习收获|"
    r"实习安排与待遇|实习待遇|工作时间|工作地点|您可以获得|你将获得))"
    r"[ \t]*(?P<note>[（(][^）)\n]{1,60}[）)])?[ \t]*(?:】[：:]?|[：:]|(?=\n))\s*"
)


def split_description(text, summary=""):
    text, invisible_spaces = re.subn(r"[\u200b\ufeff]", "", text)
    text = re.sub(r"^【?(?:岗位职责|工作职责|职责描述|工作内容|职位职责)】?\s*[：:]?\s*", "", text)
    headings = list(SECTION.finditer(text))
    duties, requirements = [], []
    start = 0
    for i, heading in enumerate(headings):
        if heading["other"]:
            continue
        end = headings[i + 1].start() if i + 1 < len(headings) else len(text)
        body = text[heading.end():end].strip()
        if not body:
            continue
        duties.append(text[start:heading.start()].strip())
        # Keep attendance and degree metadata for jobs previously shown with
        # only a summary, even after extracting an additional requirements block.
        if not requirements and summary and (heading["extra"] or heading["note"] or invisible_spaces):
            requirements.append(summary)
        requirements.append(body)
        start = end
    duties.append(text[start:].strip())
    return "\n".join(filter(None, duties)), "\n".join(requirements) or summary


def parse(page, url, *, now=None):
    identity = re.fullmatch(re.escape(BASE) + JOB_PATH, url)
    if not identity or not re.search(r"\b" + identity[1] + r"\b", page):
        raise ValueError("Missing or mismatched Shixiseng job ID")
    page = public_html(page)
    title = re.search(r"<title>([^<]+?)实习招聘-([^<]+?)实习生招聘-实习僧</title>", page)
    city = re.search(r'<span\b[^>]*class="job_position"[^>]*>([^<]+)</span>', page)
    text = plain_text(page)
    description = re.search(r"职位描述\s*[：:]\s*(.+?)\s*投递要求\s*[：:]", text, re.S)
    if not (title and city and description and description[1].strip()):
        raise ValueError("Incomplete Shixiseng job description")
    deadline = re.search(r"截止日期\s*[：:]\s*(\d{4}-\d\d-\d\d)\b", text[description.end():])
    if not deadline:
        raise ValueError("Missing Shixiseng application deadline")
    refreshed = re.search(r"(\d{4}-\d\d-\d\d)\s+\d\d:\d\d:\d\d\s*刷新", text[:description.start()])
    name, company = (html.unescape(value).strip() for value in title.groups())
    location = html.unescape(city[1]).strip()
    fields = re.findall(r'<span class="job_(?:academic|week|time)\b[^"]*"[^>]*>([^<]+)</span>', page)
    summary = "，".join(plain_text(field) for field in fields[:3])
    duties, requirements = split_description(description[1].strip(), summary)
    if not (name and company and location and (duties or requirements)) or re.search(
        r"[\ue000-\uf8ff\ufffd]", name + company + location + duties + requirements
    ):
        raise ValueError("Unreadable Shixiseng job description")
    now = now or datetime.datetime.now(datetime.timezone.utc)
    expired = datetime.date.fromisoformat(deadline[1]) < now.astimezone(CHINA_TIME).date()
    closed = re.search(r"(?:职位|岗位)已(?:下线|过期|截止|关闭)|已停止招聘", text)
    return {
        "id": "shixiseng-" + identity[1],
        "title": name,
        "company": company,
        "city": location,
        "published": "",
        "refreshedAt": datetime.date.fromisoformat(refreshed[1]).isoformat() if refreshed else "",
        "deadline": deadline[1],
        "requirements": requirements,
        "duties": duties,
        "url": url,
        "collectedAt": now.isoformat(),
        "source": "实习僧",
        "availability": "closed" if expired or closed else "listed",
    }
