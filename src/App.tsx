import { useEffect, useRef, useState } from 'react';
import { DOCTRINES, STORAGE_KEY, assignToday, completeCount, createState, definition, exportMarkdown, isAppState, localDay, percentage, roman, topicId, topicName, wordCount, writeEntry } from './doctrine';
import type { AppState, DoctrineId } from './doctrine';
import { MaterialSurface } from './Materials';
import { Engraving, Icon, InkFilters, Monogram, Progress, SealMark } from './Artwork';

type View = 'today' | 'collection' | 'settings';
type Reader = { doctrine: DoctrineId; topic?: string } | null;

function loadState(): { state: AppState; error: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      let saved: unknown;
      try { saved = JSON.parse(raw); }
      catch { return { state: assignToday(createState()), error: 'Your saved data could not be read. It has been preserved; export a recovery copy before continuing.' }; }
      if (!isAppState(saved)) return { state: assignToday(createState()), error: 'Your saved data could not be read. It has been preserved; export a recovery copy before continuing.' };
      return { state: assignToday(saved), error: '' };
    }
    return { state: assignToday(createState()), error: '' };
  } catch { return { state: assignToday(createState()), error: 'Browser storage is unavailable. Export your writing before closing this page.' }; }
}

function download(content: string, filename: string, mime = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([content], { type: `${mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [initial] = useState(loadState);
  const [state, setState] = useState(initial.state);
  const [storageError, setStorageError] = useState(initial.error);
  const [view, setView] = useState<View>('today');
  const [day, setDay] = useState(localDay());
  const [reader, setReader] = useState<Reader>(null);
  const [editing, setEditing] = useState(false);
  const [saveStatus, setSaveStatus] = useState(initial.error ? 'Not saved' : 'Saved on this device');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'all' | 'complete'>('all');
  const editor = useRef<HTMLTextAreaElement>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storageBlocked = useRef(Boolean(initial.error));
  const d = definition(state.settings.doctrine);
  const manuscript = state.manuscripts[d.id];
  const todayTopic = manuscript.assignments[day];
  const entry = todayTopic ? manuscript.entries[todayTopic] : undefined;
  const sealed = Boolean(entry?.sealedAt);
  const editorBody = editing ? (entry?.revision ?? entry?.body ?? '') : (entry?.body ?? '');
  const complete = completeCount(manuscript) === d.topics.length;
  const date = new Date(`${day}T12:00:00`);

  useEffect(() => {
    if (storageBlocked.current) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); setSaveStatus('Saved on this device'); setStorageError(''); }
    catch { setSaveStatus('Not saved'); setStorageError('Browser storage is full or unavailable. Export your writing to keep a copy.'); }
  }, [state]);

  useEffect(() => {
    const updateDay = () => {
      const next = localDay();
      if (next !== day) { setDay(next); setState(s => assignToday(s, next)); setEditing(false); }
    };
    const timer = setInterval(updateDay, 15000);
    window.addEventListener('focus', updateDay);
    document.addEventListener('visibilitychange', updateDay);
    return () => { clearInterval(timer); window.removeEventListener('focus', updateDay); document.removeEventListener('visibilitychange', updateDay); };
  }, [day]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const value: unknown = JSON.parse(event.newValue);
        if (isAppState(value)) setState(assignToday(value));
      } catch { /* Keep the current in-memory manuscript if another tab writes invalid data. */ }
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.paper = state.settings.paper;
    document.documentElement.dataset.ink = state.settings.ink;
    document.documentElement.dataset.texture = String(state.settings.texture);
  }, [state.settings]);

  const announce = (text: string) => {
    setNotice(text);
    if (noticeTimer.current) clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(''), 4000);
  };
  const navigate = (next: View) => { setView(next); setReader(null); setEditing(false); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const settings = (patch: Partial<AppState['settings']>) => { setState(s => ({ ...s, settings: { ...s.settings, ...patch } })); setEditing(false); };
  const changeBody = (body: string) => {
    if (!todayTopic) return;
    setSaveStatus('Saving…');
    setState(s => writeEntry(s, d.id, todayTopic, body));
  };
  const sealEntry = () => {
    if (!todayTopic || !editorBody.trim()) return;
    setState(s => writeEntry(s, d.id, todayTopic, editorBody, true));
    setEditing(false);
    announce(editing ? 'Revision saved.' : 'Entry sealed.');
  };
  const exportAll = () => { download(JSON.stringify(state, null, 2), `daily-doctrine-${day}.json`, 'application/json'); announce('Backup exported.'); };
  const exportDoctrine = (id: DoctrineId) => { download(exportMarkdown(id, state.manuscripts[id]), `${id}-${day}.md`); announce('Manuscript exported.'); };
  const openReader = (id: DoctrineId) => { setReader({ doctrine: id }); setView('collection'); setFilter('all'); window.scrollTo({ top: 0, behavior: 'instant' }); };

  return <div className="app-shell">
    <InkFilters />
    <MaterialSurface kind="fabric" />
    <MaterialSurface kind="lace" />
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="masthead">
      <button className="brand" onClick={() => navigate('today')} aria-label="Daily Doctrine home"><Monogram /><span>Daily Doctrine<span className="brand-period">.</span></span></button>
      <nav aria-label="Main navigation">
        <button className={view === 'today' ? 'nav-item active' : 'nav-item'} aria-current={view === 'today' ? 'page' : undefined} onClick={() => navigate('today')}><Icon name="quill" size={16} />Today</button>
        <button className={view === 'collection' ? 'nav-item active' : 'nav-item'} aria-current={view === 'collection' ? 'page' : undefined} onClick={() => navigate('collection')}><Icon name="book" size={16} />My doctrines</button>
        <span className="nav-divider" />
        <button className={view === 'settings' ? 'nav-item active settings-nav' : 'nav-item settings-nav'} aria-label="Settings" aria-current={view === 'settings' ? 'page' : undefined} onClick={() => navigate('settings')}><Icon name="settings" size={17} /><span>Settings</span></button>
      </nav>
    </header>

    {storageError && <div className="storage-warning" role="alert"><span>{storageError}</span><button onClick={exportAll}>Export current writing</button>{initial.error.includes('preserved') && <button onClick={() => { download(localStorage.getItem(STORAGE_KEY) ?? '', `daily-doctrine-recovery-${day}.json`, 'application/json'); }}>Export recovery copy</button>}</div>}

    <main id="main" tabIndex={-1}>
      {view === 'today' && <section className={`daily-sheet ${sealed && !editing ? 'is-sealed' : ''}`} aria-label="Daily writing">
        <div className="manuscript-page">
          <MaterialSurface paper={state.settings.paper} grain={state.settings.texture} />
          <MaterialSurface kind="frame" />
          <div className="sheet-meta">
            <button className="sheet-doctrine" aria-label={`Change doctrine: ${d.name}`} onClick={() => navigate('settings')}>{d.name}<Icon name="arrow" size={12} /></button>
            <span className="sheet-section">{todayTopic ? `${roman(Number(todayTopic))} / ${roman(d.topics.length)}` : 'Complete'}</span>
            <time dateTime={day}>{date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
          </div>
          <h1 id="daily-prompt" className="sheet-title">{todayTopic ? topicName(d.id, todayTopic) : d.title}</h1>
          {todayTopic ? <>
            {sealed && !editing ? <div className="sealed-writing" aria-label="Sealed entry">{entry?.body}</div> : <textarea ref={editor} className="writing-input" aria-label={`Your writing ${topicName(d.id, todayTopic).toLowerCase()}`} placeholder="Begin here…" value={editorBody} onChange={e => changeBody(e.target.value)} spellCheck />}
            {sealed && !editing && <div className="page-seal"><SealMark style={state.settings.seal} /></div>}
            <div className="sheet-footer">
              <div className="sheet-status"><span>{wordCount(editorBody)} {wordCount(editorBody) === 1 ? 'word' : 'words'}</span><span className="saved-status" role="status">{!storageError && <Icon name="check" size={12} />}{saveStatus}</span></div>
              {sealed && !editing && <span className="daily-note">{complete ? 'Manuscript complete' : 'A new subject tomorrow'}</span>}
              {sealed && !editing ? <button className="button button-outline" onClick={() => setEditing(true)}>{entry?.revision !== undefined ? 'Resume revision' : 'Revise entry'}<Icon name="quill" size={15} /></button> : <button className="button seal-action" disabled={!editorBody.trim()} onClick={sealEntry}><span>{editing ? 'Save revision' : 'Seal entry'}</span>{editing ? <Icon name="check" size={19} /> : <SealMark style="wax" small />}</button>}
            </div>
          </> : <div className="finished-page"><SealMark style={state.settings.seal} /><p>{d.topics.length} of {d.topics.length} sections</p><button className="text-link" onClick={() => openReader(d.id)}>Read manuscript<Icon name="arrow" /></button></div>}
        </div>
      </section>}

      {view === 'collection' && !reader && <section className="collection-view">
        <div className="view-heading"><div><div className="eyebrow">The collection</div><h1>My doctrines</h1></div><button className="button button-outline" onClick={exportAll}><Icon name="download" size={16} />Export all</button></div>
        <div className="doctrine-grid">{DOCTRINES.map(item => {
          const m = state.manuscripts[item.id]; const count = completeCount(m); const pct = percentage(item.id, m);
          return <article className="doctrine-card" key={item.id}><div className="book-cover"><div className="cover-border"><span className="cover-volume">Volume {item.numeral}</span><h2>{item.title}</h2><Engraving variant={item.id} /><span className="cover-bottom">Daily Doctrine</span></div></div><div className="card-details"><div className="card-progress-label"><span>{count} of {item.topics.length} sections</span><strong>{pct}%</strong></div><Progress value={pct} /><button className="text-link" onClick={() => openReader(item.id)}>Open manuscript<Icon name="arrow" size={17} /></button></div></article>;
        })}</div>
      </section>}

      {view === 'collection' && reader && (() => {
        const rd = definition(reader.doctrine); const rm = state.manuscripts[rd.id]; const selected = reader.topic; const re = selected ? rm.entries[selected] : undefined;
        return <section className="reader-view"><button className="text-link back-link" onClick={() => selected ? setReader({ doctrine: rd.id }) : setReader(null)}><Icon name="back" size={16} />{selected ? 'Contents' : 'My doctrines'}</button><div className="view-heading"><div><div className="eyebrow">Volume {rd.numeral}<span className="eyebrow-dot">·</span>{percentage(rd.id, rm)}% complete</div><h1>{selected ? topicName(rd.id, selected) : rd.title}</h1></div><button className="button button-outline" onClick={() => exportDoctrine(rd.id)}><Icon name="download" size={16} />Export manuscript</button></div>
          {selected ? <article className="reading-page"><MaterialSurface paper={state.settings.paper} grain={state.settings.texture} /><MaterialSurface kind="frame" /><div className="reading-title"><span className="eyebrow">Section {roman(Number(selected))}</span><span>{re?.sealedAt ? 'Sealed' : 'Draft'}</span></div><div className="reading-body">{re?.body}</div>{re?.sealedAt && <SealMark style={state.settings.seal} />}<div className="reading-bottom"><span>{wordCount(re?.body ?? '')} words</span>{rm.assignments[day] === selected && <button className="text-link" onClick={() => { settings({ doctrine: rd.id }); navigate('today'); }}>Open today’s page<Icon name="arrow" size={15} /></button>}</div></article> : <><div className="contents-toolbar"><h2>Contents <span>{completeCount(rm)} / {rd.topics.length}</span></h2><div className="segmented" aria-label="Filter sections"><button className={filter === 'all' ? 'selected' : ''} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All sections</button><button className={filter === 'complete' ? 'selected' : ''} aria-pressed={filter === 'complete'} onClick={() => setFilter('complete')}>Completed</button></div></div>
            <div className="contents-list">{rd.topics.map((_, i) => { const t = topicId(i); const e = rm.entries[t]; if (filter === 'complete' && !e?.sealedAt) return null; const isToday = rm.assignments[day] === t; const available = Boolean(e?.body.trim()) || isToday; return <button key={t} className={`contents-row ${available ? '' : 'unwritten'}`} disabled={!available} onClick={() => e?.body.trim() ? setReader({ doctrine: rd.id, topic: t }) : (settings({ doctrine: rd.id }), navigate('today'))}><span className="content-number">{roman(i + 1)}.</span><span className="content-title">{topicName(rd.id, t)}</span><span className="content-state">{e?.sealedAt ? <><Icon name="check" size={13} />Sealed</> : isToday ? 'Today’s page' : e?.body.trim() ? 'Draft' : 'Unwritten'}</span>{available && <Icon name="arrow" size={15} />}</button>; })}</div>
            {filter === 'complete' && !completeCount(rm) && <div className="empty-state"><Icon name="book" size={28} /><h3>No sealed entries yet.</h3><button className="text-link" onClick={() => { settings({ doctrine: rd.id }); navigate('today'); }}>Open today’s page<Icon name="arrow" size={15} /></button></div>}
          </>}
        </section>;
      })()}

      {view === 'settings' && <section className="settings-view"><div className="view-heading"><div><div className="eyebrow">The writing desk</div><h1>Settings</h1></div><span className="settings-saved"><Icon name="check" size={14} />{storageError ? 'Not saved' : 'Changes saved'}</span></div>
        <div className="settings-layout"><div className="settings-controls">
          <fieldset className="setting-group"><legend>Doctrine</legend><div className="doctrine-options">{DOCTRINES.map(item => <button key={item.id} className={`doctrine-option ${d.id === item.id ? 'selected' : ''}`} aria-pressed={d.id === item.id} onClick={() => settings({ doctrine: item.id })}><span className="radio-dot" /><span>{item.name}</span><span className="option-detail">{item.topics.length} sections</span></button>)}</div></fieldset>
          <fieldset className="setting-group"><legend>Paper</legend><div className="swatch-options">{(['vellum', 'cotton', 'parchment'] as const).map(paper => <button className={`swatch-option ${state.settings.paper === paper ? 'selected' : ''}`} aria-pressed={state.settings.paper === paper} onClick={() => settings({ paper })} key={paper}><span className={`paper-swatch paper-${paper}`}>{state.settings.paper === paper && <Icon name="check" size={18} />}</span><span>{paper === 'cotton' ? 'Cotton' : paper === 'vellum' ? 'Vellum' : 'Parchment'}</span></button>)}</div><label className="texture-option"><span>Paper grain</span><input type="checkbox" checked={state.settings.texture} onChange={e => settings({ texture: e.target.checked })} /><span className="toggle-track" /></label></fieldset>
          <fieldset className="setting-group"><legend>Ink</legend><div className="ink-options">{([{ id: 'iron', label: 'Iron gall' }, { id: 'sepia', label: 'Sepia' }, { id: 'indigo', label: 'Indigo' }] as const).map(ink => <button className={`ink-option ${state.settings.ink === ink.id ? 'selected' : ''}`} aria-pressed={state.settings.ink === ink.id} onClick={() => settings({ ink: ink.id })} key={ink.id}><span className={`ink-swatch ink-${ink.id}`}>{state.settings.ink === ink.id && <Icon name="check" size={13} />}</span>{ink.label}</button>)}</div></fieldset>
          <fieldset className="setting-group"><legend>Impression</legend><div className="seal-options">{([{ id: 'gold', label: 'Gold emboss' }, { id: 'wax', label: 'Wax seal' }, { id: 'blind', label: 'Blind emboss' }] as const).map(seal => <button key={seal.id} className={`seal-option ${state.settings.seal === seal.id ? 'selected' : ''}`} aria-pressed={state.settings.seal === seal.id} onClick={() => settings({ seal: seal.id })}><SealMark style={seal.id} small /><span>{seal.label}</span></button>)}</div></fieldset>
          <div className="setting-group export-setting"><h2>Your writing</h2><p>Saved in this browser. Export a backup to keep a separate copy.</p><button className="button button-outline" onClick={exportAll}><Icon name="download" size={16} />Export backup</button></div>
        </div><aside className="appearance-preview" aria-label="Appearance preview"><span className="eyebrow">Paper & impression</span><div className="sample-page"><MaterialSurface paper={state.settings.paper} grain={state.settings.texture} /><MaterialSurface kind="frame" /><Monogram small /><span className="sample-volume">Volume {d.numeral}</span><h2>{d.title}</h2><div className="sample-rule" /><p>{topicName(d.id, todayTopic ?? '1')}</p><div className="sample-lines"><span /><span /><span /><span /></div><SealMark style={state.settings.seal} /></div><button className="text-link" onClick={() => navigate('today')}>Return to today’s page<Icon name="arrow" size={16} /></button></aside></div>
      </section>}
    </main>

    {view !== 'today' && <footer className="site-footer"><span>Daily Doctrine<span className="footer-dot">.</span></span><div><span>Est. {new Date().getFullYear()}</span><span className="small-diamond">◆</span><span>Private manuscripts</span></div><span className="footer-local"><span className="status-dot" />{storageError ? 'Export to keep a copy' : 'Stored on this device'}</span></footer>}
    <div className={`toast ${notice ? 'visible' : ''}`} role="status">{notice && <><Icon name="check" size={16} />{notice}</>}</div>
  </div>;
}
