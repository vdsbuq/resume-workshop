import {useEffect, useRef, useState} from 'react';
import {Check, ChevronDown, Search, X} from 'lucide-react';
import {majorGroups, majorList, majors, searchMajors, subjects} from '@/lib/career-directions';

type Props = {value: string; onChange: (name: string) => void};

export default function MajorPicker({value, onChange}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [subject, setSubject] = useState('管理学');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const searching = !!query.trim();
  const results = searching ? searchMajors(query) : [];

  useEffect(() => {
    if (!open || searching) return;
    for (const selected of dialog.current?.querySelectorAll('[aria-pressed="true"]') ?? []) {
      selected.scrollIntoView({block: 'nearest'});
    }
  }, [open, subject, searching]);

  function show() {
    setSubject(majorList.find(item => item.name === value)?.subject ?? '管理学');
    setQuery('');
    setOpen(true);
    dialog.current?.showModal();
    search.current?.focus();
  }

  function choose(name: string) {
    dialog.current?.close();
    onChange(name);
  }

  function option(name: string, detail?: string) {
    return <button type="button" key={name} aria-pressed={value === name} onClick={() => choose(name)}>
      <span>{name}{detail && <small>{detail}</small>}</span>
      {value === name && <Check size={16} aria-hidden/>}
    </button>;
  }

  return <>
    <div className="major-field">
      <label htmlFor="choose-major">专业背景</label>
      <button type="button" id="choose-major" aria-haspopup="dialog" onClick={show} title={value}>
        <span>{value === majors[0] ? '不限专业' : value}</span><ChevronDown size={16} aria-hidden/>
      </button>
    </div>
    <dialog className="major-picker" ref={dialog} aria-labelledby="major-title" onClose={() => setOpen(false)}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <header>
        <h2 id="major-title">选择专业</h2>
        <button type="button" aria-label="关闭" onClick={() => dialog.current?.close()}><X size={20}/></button>
        <div className="major-search">
          <Search size={19} aria-hidden/>
          <input ref={search} aria-label="搜索专业" placeholder="输入专业名称、简称或专业代码"
            value={query} onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && results.length) {
                event.preventDefault();
                choose(results[0].name);
              }
            }}/>
          {query && <button type="button" aria-label="清空专业搜索" onClick={() => { setQuery(''); search.current?.focus(); }}><X size={16}/></button>}
        </div>
      </header>
      {open && (searching ?
        <div className="major-results" key={query}>
          <h3 role="status">{results.length ? `找到 ${results.length} 个专业` : '未找到专业，请尝试更短的关键词'}</h3>
          <div className="major-grid">{results.map(item => option(item.name, item.group + ' · ' + item.code))}</div>
        </div> :
        <div className="major-browse">
          <nav aria-label="学科门类">
            {subjects.map(name => <button type="button" key={name} aria-pressed={name === subject}
              onClick={() => setSubject(name)}>{name}</button>)}
          </nav>
          <div className="major-results" key={subject}>
            {majorGroups.filter(group => group.subject === subject).map(group =>
              <section key={group.label}>
                <h3>{group.label}</h3>
                <div className="major-grid">{group.majors.map(name => option(name))}</div>
              </section>
            )}
          </div>
        </div>
      )}
      <footer>
        <button type="button" onClick={() => choose(majors[0])}>不限专业</button>
        <button type="button" onClick={() => choose('其他专业')}>其他专业</button>
      </footer>
    </dialog>
  </>;
}
