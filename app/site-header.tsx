import { ChevronRight, FileText, Layers } from "lucide-react";
import Link from "next/link";

type HeaderProps =
  | { current: "editor" }
  | { current: "jobs" | "preparation"; onJobs: () => void; onPreparation: () => void };

export default function SiteHeader(props: HeaderProps) {
  return (
    <header className="site-header">
      <Link href="/" className="site-brand">
        <span><Layers size={20} /></span>大学生求职准备站
      </Link>
      <nav className="site-sections" aria-label="工作台区域">
        {props.current === "editor" ? (
          <>
            <Link href="/career?view=jobs" prefetch={false}>找实习</Link>
            <Link href="/career?view=preparation" prefetch={false}>我的准备</Link>
          </>
        ) : (
          <>
            <button aria-current={props.current === "jobs" ? "page" : undefined} onClick={props.onJobs}>找实习</button>
            <button aria-current={props.current === "preparation" ? "page" : undefined} onClick={props.onPreparation}>我的准备</button>
          </>
        )}
      </nav>
      <Link href="/" className="site-editor" aria-current={props.current === "editor" ? "page" : undefined}>
        <FileText size={16} />简历编辑器<ChevronRight size={14} />
      </Link>
    </header>
  );
}
