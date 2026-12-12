import {
  BadgeCheck, BriefcaseBusiness, FolderKanban, GraduationCap, UserRound,
  type LucideIcon,
} from "lucide-react";
import { sectionNames, type Resume, type TemplateKey } from "@/lib/resume";

const sections = [
  ["education", GraduationCap],
  ["projects", FolderKanban],
  ["experience", BriefcaseBusiness],
] as const;

function Heading({ icon: Icon, title }: { icon: LucideIcon; title: string }) {
  return (
    <h2>
      <span><Icon size="1.1em" strokeWidth={1.8} aria-hidden />{title}</span>
    </h2>
  );
}

function Profile({ resume }: { resume: Resume }) {
  const p = resume.personal;
  const contact = [
    ["电话", p.phone], ["邮箱", p.email], ["现居地", p.city],
    ["毕业时间", p.graduation], ["年龄", p.age], ["籍贯", p.hometown],
    ["政治面貌", p.politicalStatus], ["个人链接", p.link],
  ].filter(([, value]) => value?.trim());
  return (
    <header className="resume-header">
      {resume.photo && <img className="resume-photo" src={resume.photo} alt="简历证件照" />}
      <div className="profile-info">
        <div className="profile-title">
          <h1>{p.name.trim() || "你的姓名"}</h1>
          {p.role.trim() && <p className="resume-role">{p.role}</p>}
        </div>
        {contact.length > 0 && (
          <div className="resume-contact">
            {contact.map(([label, value]) => (
              <span key={label}><b>{label}</b>{value}</span>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

function Skills({ text }: { text: string }) {
  if (!text.trim()) return null;
  return (
    <section className="resume-section resume-skills">
      <Heading icon={BadgeCheck} title="技能与证书" />
      <div>
        {text.split("\n").filter(line => line.trim()).map((line, index) => {
          const label = line.match(/^([^：:]{1,10}：|[^：:]{1,10}:\s+)/)?.[0];
          return <p key={index}>{label ? <><strong>{label}</strong>{line.slice(label.length)}</> : line}</p>;
        })}
      </div>
    </section>
  );
}

function Experience({ resume }: { resume: Resume }) {
  return (
    <>
      {resume.personal.summary.trim() && (
        <section className="resume-section section-summary">
          <Heading icon={UserRound} title="个人简介" />
          <p>{resume.personal.summary}</p>
        </section>
      )}
      {sections.map(([key, icon]) => {
        const entries = resume[key].filter(e =>
          [e.title, e.subtitle, e.period, e.description].some(value => value.trim()),
        );
        if (!entries.length) return null;
        return (
          <section className={"resume-section section-" + key} key={key}>
            <Heading title={sectionNames[key]} icon={icon} />
            <div>
              {entries.map(e => (
                <article className="resume-entry" key={e.id}>
                  {(e.title || e.subtitle || e.period) && (
                    <div className="entry-heading">
                      <div>
                        {e.title && <h3>{e.title}</h3>}
                        {e.subtitle && <span>{e.subtitle}</span>}
                      </div>
                      {e.period && <span className="entry-date">{e.period}</span>}
                    </div>
                  )}
                  {e.description.trim() && (
                    <ul>
                      {e.description.split("\n").filter(line => line.trim()).map((line, i) => (
                        <li key={i}>{line.replace(/^[-•]\s*/, "")}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

type PreviewProps = {
  resume: Resume;
  template?: TemplateKey;
  copy?: boolean;
};

export default function ResumePreview({ resume, template = resume.template, copy }: PreviewProps) {
  const profile = <Profile resume={resume} />;
  const skills = <Skills text={resume.skills} />;
  const entries = <Experience resume={resume} />;
  return (
    <div className={"resume-sheet " + template} id={copy ? undefined : "resume-document"}>
      {template === "sidebar" ? (
        <>
          <div className="resume-rail">{profile}{skills}</div>
          <div className="resume-main">{entries}</div>
        </>
      ) : (
        <>{profile}{entries}{skills}</>
      )}
    </div>
  );
}
