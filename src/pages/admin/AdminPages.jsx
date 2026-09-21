import { useState } from 'react';
import { adminApi } from '../../api/client';
import { fmtDateTime } from '../../api/format';
import { BusyButton, ErrorBox, Spinner, Toast, useAsync } from '../../components/ui';

const KNOWN = [
  ['about', 'About', 'Shown on the About screen in the app.'],
  ['disclaimer', 'Medical disclaimer', 'Shown at sign-up and in the app menu.'],
  ['privacy', 'Privacy policy', 'Optional.'],
  ['terms', 'Terms of use', 'Optional.'],
];

export default function AdminPages() {
  const { data, loading, error, reload } = useAsync(() => adminApi.pages(), []);
  const [slug, setSlug] = useState('about');
  const [draft, setDraft] = useState(null);
  const [toast, setToast] = useState(null);
  const [err, setErr] = useState(null);

  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const pages = data.pages || [];
  const current = pages.find((p) => p.slug === slug);
  const known = KNOWN.find((k) => k[0] === slug);
  const value = draft || { title: current?.title || (known ? known[1] : ''), content: current?.content || '' };

  const save = async () => {
    setErr(null);
    try { await adminApi.savePage(slug, { title: value.title.trim(), content: value.content }); setDraft(null); setToast({ message: 'Page saved' }); reload(); }
    catch (e) { setErr(e); }
  };

  return (
    <>
      <div className="page-head">
        <div><h1>App pages</h1><p className="muted small">Text shown inside the mobile app. Owners see changes immediately.</p></div>
      </div>

      <div className="tabs">
        {KNOWN.map(([s, label]) => (
          <button key={s} className={'tab' + (slug === s ? ' active' : '')} onClick={() => { setSlug(s); setDraft(null); setErr(null); }}>{label}</button>
        ))}
      </div>

      <div className="card">
        <p className="muted small">{known ? known[2] : ''} {current ? '· Last updated ' + fmtDateTime(current.updated_at) : '· Not created yet'}</p>
        <ErrorBox error={err} />
        <div className="field"><label>Title</label>
          <input value={value.title} onChange={(e) => setDraft({ ...value, title: e.target.value })} /></div>
        <div className="field"><label>Content</label>
          <textarea style={{ minHeight: 320 }} value={value.content} onChange={(e) => setDraft({ ...value, content: e.target.value })} /></div>
        <div className="row">
          <BusyButton onClick={save} disabled={!value.title.trim() || !value.content.trim()}>Save page</BusyButton>
          {draft && <button className="btn-outline" onClick={() => setDraft(null)}>Cancel changes</button>}
        </div>
      </div>

      <Toast toast={toast} onDone={() => setToast(null)} />
    </>
  );
}
