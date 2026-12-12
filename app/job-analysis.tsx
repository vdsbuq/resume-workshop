"use client";

import { ChevronDown, FileSearch } from "lucide-react";
import { useId, useState } from "react";
import type { Resume } from "@/lib/resume";

export default function JobAnalysis({ resume }: { resume: Resume }) {
  const jobId = useId();
  const [job, setJob] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ text: string; snapshot: string } | null>(null);
  // Contact details are unnecessary for evidence comparison.
  const material = JSON.stringify({ role: resume.personal.role, summary: resume.personal.summary, education: resume.education, projects: resume.projects, experience: resume.experience, skills: resume.skills });
  const snapshot = JSON.stringify([job, material]);
  async function analyze() {
    if (busy) return;
    const text = JSON.stringify({ jobDescription: job, resume: JSON.parse(material) });
    if (!job.trim() || !password.trim()) { setError("请填写岗位描述和演示口令。"); return; }
    if (text.length > 16000) { setError("材料过长，请精简岗位描述或简历经历后重试。"); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/polish", { method: "POST", headers: { "Content-Type": "application/json", "x-demo-password": password }, body: JSON.stringify({ action: "analyze", text }), signal: AbortSignal.timeout(50000) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "分析失败，请重试。");
      setResult({ text: data.suggestion, snapshot });
    } catch (err) { setError(err instanceof Error && err.name === "TimeoutError" ? "分析超时，请稍后重试。" : err instanceof Error ? err.message : "连接失败，请重试。"); }
    finally { setBusy(false); }
  }
  return <details className="job-analysis">
    <summary>
      <FileSearch size={17} aria-hidden="true" />
      岗位分析与求职决策
      <ChevronDown className="analysis-chevron" size={17} aria-hidden="true" />
    </summary>
    <div className="analysis-content">
      <div className="analysis-heading">
        <label htmlFor={jobId}>目标岗位描述</label>
        <button type="button" disabled={busy} onClick={() => {
          setJob("【虚构演示岗位】数据分析实习生：使用 Excel 整理业务数据，使用 SQL 查询数据库，制作可视化图表，与业务团队沟通分析结果。有问卷分析或课程项目经验优先。");
          setError("");
        }}>试用示例岗位</button>
      </div>
      <textarea id={jobId} rows={5} maxLength={6000} value={job}
        aria-describedby={jobId + "-count"} onChange={event => setJob(event.target.value)}
        placeholder="粘贴招聘信息中的岗位职责和任职要求" />
      <div className="analysis-count" id={jobId + "-count"}>{job.length} / 6000 字</div>
      <p>将向 DeepSeek 发送岗位描述和简历正文，跳过姓名、联系方式和照片字段。请先检查正文中的个人信息。</p>
      <div className="analysis-actions">
        <label className="field">
          <span>AI 演示口令</span>
          <input type="password" autoComplete="off" value={password} onChange={event => setPassword(event.target.value)} />
        </label>
        <button type="button" className="btn btn-main" disabled={busy} onClick={analyze}>
          {busy ? "正在分析…" : "开始岗位分析"}
        </button>
      </div>
      {error && <p role="alert">{error}</p>}
      {result && <section aria-live="polite">
        <h3>岗位要求与简历对照</h3>
        {result.snapshot !== snapshot && <p role="status">材料已修改，请重新分析。下方仍为上次结果。</p>}
        <p className="analysis-report">{result.text}</p>
        <p>“未体现”指简历中没有相关描述。请根据实际经历核对建议。</p>
      </section>}
    </div>
  </details>;
}
