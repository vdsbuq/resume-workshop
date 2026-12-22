import datetime
import unittest

from scripts import shixiseng


URL = "https://www.shixiseng.com/intern/inn_012example"
PAGE = """
<title>商务助理实习招聘-示例&amp;公司实习生招聘-实习僧</title>
<script>window.jobId="inn_012example";const fake="职位描述：非法投递要求：";</script>
<div><span>2026-12-02 09:30:00</span> <span>刷新</span></div>
<span title="深圳" class="job_position">深圳</span>
<span class="job_academic">本科</span>
<span class="job_week cutom_font">4天／周</span>
<span class="job_time cutom_font">实习3个月</span>
<div>职位描述：</div>
<p>工作内容：</p><p>报价核对<br/>整理档案</p>
<p>任职资格：</p><p>熟悉&nbsp;Excel</p>
<div>投递要求：</div><div>简历要求：中文</div>
<div>截止日期：2026-12-31</div>
"""
LAST_MINUTE = datetime.datetime.fromisoformat("2026-12-31T15:59:00+00:00")


class ShixisengTests(unittest.TestCase):
    def test_search_url_encodes_user_input(self):
        self.assertEqual(
            shixiseng.search_url("新闻&x"),
            "https://www.shixiseng.com/interns?keyword=%E6%96%B0%E9%97%BB%26x",
        )

    def test_filter_and_deduplicate_links(self):
        page = f"""
        <a href="{URL}?pcm=pc_SearchList">商务助理</a>
        <a href="/intern/inn_012example">同一职位</a>
        <a href="https://example.com/intern/inn_other">站外职位</a>
        <a href="{URL}/../../bad">非法路径</a>
        <script>'<a href="/intern/inn_abc">不在页面上</a>'</script>
        """
        self.assertEqual(shixiseng.discover_links(page), [URL])
        with self.assertRaises(ValueError):
            shixiseng.discover_links("<title>请登录</title>")

    def test_fields_and_dates(self):
        job = shixiseng.parse(PAGE, URL, now=LAST_MINUTE)
        self.assertEqual(job["title"], "商务助理")
        self.assertEqual(job["company"], "示例&公司")
        self.assertEqual(job["city"], "深圳")
        self.assertEqual(job["duties"], "报价核对\n整理档案")
        self.assertEqual(job["requirements"], "熟悉 Excel")
        self.assertEqual(job["published"], "")
        self.assertEqual(job["refreshedAt"], "2026-12-02")
        self.assertEqual(job["deadline"], "2026-12-31")
        self.assertEqual(job["availability"], "listed")

    def test_deadline_uses_china_midnight_and_early_closure(self):
        midnight = LAST_MINUTE + datetime.timedelta(minutes=1)
        self.assertEqual(shixiseng.parse(PAGE, URL, now=midnight)["availability"], "closed")
        closed = PAGE + "<div>职位已下线</div>"
        self.assertEqual(shixiseng.parse(closed, URL, now=LAST_MINUTE)["availability"], "closed")

    def test_dates_in_duties_do_not_override_the_source_metadata(self):
        page = PAGE.replace("报价核对", "报价截止日期：2024-01-02")
        job = shixiseng.parse(page, URL, now=LAST_MINUTE)
        self.assertEqual(job["deadline"], "2026-12-31")
        self.assertEqual(job["availability"], "listed")

    def test_unstructured_description_preserves_text_and_metadata(self):
        job = shixiseng.parse(PAGE.replace("任职资格：", ""), URL)
        self.assertIn("熟悉 Excel", job["duties"])
        self.assertEqual(job["requirements"], "本科，4天／周，实习3个月")

    def test_additional_headings_retain_schedule_and_extract_qualifications(self):
        for heading in ("工作要求：", "语言要求:", "二、专业要求", "3. 能力要求", "【必备要求】",
                        "职责要求", "要求：", "我们希望你", "任职资格（学历、技能等要求）"):
            with self.subTest(heading=heading):
                job = shixiseng.parse(PAGE.replace("任职资格：", heading), URL, now=LAST_MINUTE)
                self.assertEqual(job["duties"], "报价核对\n整理档案")
                self.assertEqual(job["requirements"], "本科，4天／周，实习3个月\n熟悉 Excel")

    def test_only_explicit_sections_count_as_requirements(self):
        for text in ("按照经理要求执行审计", "收集客户要求：整理表格", "及时分析工作要求。",
                     "根据脚本或素材要求，进行剪辑", "负责岗位要求登记"):
            self.assertEqual(shixiseng.split_description(text), (text, ""))
        self.assertEqual(
            shixiseng.split_description("岗位职责：采访写作。工作要求：新闻或中文专业"),
            ("采访写作。", "新闻或中文专业"),
        )
        self.assertEqual(
            shixiseng.split_description("后端开发 要求： 熟悉Python、SQL"),
            ("后端开发", "熟悉Python、SQL"),
        )

    def test_resumes_duties_after_requirements(self):
        text = ("一、基本条件\n本科及以上\n二、能力要求\n熟悉Excel\n三、工作内容（对应要求）\n"
                "文档归档\n任职要求\u200b\n良好沟通能力\n其他福利：提供实习补贴")
        duties, requirements = shixiseng.split_description(text)
        self.assertEqual(requirements, "本科及以上\n熟悉Excel\n良好沟通能力")
        self.assertIn("文档归档", duties)
        self.assertIn("提供实习补贴", duties)

    def test_reject_unusable_pages(self):
        for malformed in (
            "<html>登录后查看</html>",
            PAGE.replace("inn_012example", "inn_other"),
            PAGE.replace("截止日期", "其他"),
            PAGE.replace("2026-12-31", "2026-13-31"),
            PAGE.replace("熟悉", "&#xe636;"),
        ):
            with self.assertRaises(ValueError):
                shixiseng.parse(malformed, URL)
