import { useState } from 'react';
import { useStudio, PanelHeader, postInBatches, initials } from './lib.jsx';
import { ServiceList } from './Dashboard.jsx';
import { IconDownload, IconRestore, IconShield, IconUpload, IconCheck, IconAlert, IconLogout, IconExternal } from './icons.jsx';

const INCLUDED = [
  ['books', 'Books'], ['content_items', 'Stories, articles & videos'], ['quiz_questions', 'Quiz questions'],
  ['inquiries', 'Enquiries'], ['subscribers', 'Subscribers'], ['media', 'File list (files stay in R2)']
];

export default function Settings() {
  const { toast, status, refreshStatus, me, logout } = useStudio();
  const [msg, setMsg] = useState(null); // { kind, text }
  const [file, setFile] = useState('');
  const [busy, setBusy] = useState(false);

  const restore = async e => {
    const chosen = e.target.files[0];
    if (!chosen) return;
    setFile(chosen.name);
    try {
      const data = JSON.parse(await chosen.text());
      if (!data || !/^pvsrv-backup/.test(data.format || '')) throw new Error('This is not a website backup file.');
      const parts = [
        ['books', '/api/books', (data.books || []).map(b => ({ ...b, id: undefined }))],
        ['stories & articles', '/api/content', (data.content || []).map(c => ({ ...c, id: undefined }))],
        ['quiz questions', '/api/quiz', data.quiz || []]
      ];
      if (!confirm(`Restore ${parts.map(p => p[2].length + ' ' + p[0]).join(', ')}? Existing entries with the same address are updated.`)) { setFile(''); return; }
      setBusy(true);
      const lines = [];
      for (const [label, path, items] of parts) {
        if (!items.length) continue;
        const r = await postInBatches(path, items, 200, (n, t) => setMsg({ kind: 'info', text: `Restoring ${label}: ${n} of ${t}…` }));
        lines.push(`${label}: ${r.created} added, ${r.updated} updated`);
      }
      setMsg({ kind: 'ok', text: 'Restore finished. ' + (lines.join('; ') || 'Nothing to restore.') });
      toast('Restore finished.');
      refreshStatus();
    } catch (err) {
      setMsg({ kind: 'error', text: err.message });
      toast(err.message, 'error');
    } finally { setBusy(false); e.target.value = ''; }
  };

  const counts = status?.counts || {};

  return (
    <section className="cms-tab-panel" id="panel-settings">
      <PanelHeader title="Backup & Settings" lead="Download a copy of everything, restore one, and check the services the website runs on." />

      <div className="sp-settings">
        <div className="sp-card sp-pad sp-setting">
          <div className="sp-setting-head">
            <span className="sp-setting-icon"><IconDownload size={20} /></span>
            <div><h2 className="sp-card-title">Backup</h2><p className="sp-help">One JSON file with everything below. Keep a copy somewhere safe, for example once a month.</p></div>
          </div>
          <ul className="sp-included">
            {INCLUDED.map(([k, label]) => (
              <li key={k}><IconCheck size={14} /><span>{label}</span><b>{counts[k] ?? '—'}</b></li>
            ))}
          </ul>
          <a className="sp-btn sp-btn-primary" href="/api/export" download><IconDownload size={16} /><span>Download backup</span></a>
        </div>

        <div className="sp-card sp-pad sp-setting">
          <div className="sp-setting-head">
            <span className="sp-setting-icon"><IconRestore size={20} /></span>
            <div><h2 className="sp-card-title">Restore</h2><p className="sp-help">Choose a backup file. Books, stories, articles and quiz questions in it are added or updated. Nothing is deleted.</p></div>
          </div>
          <label className={`sp-drop sp-drop-sm${file ? ' has-file' : ''}`}>
            <input type="file" className="sp-file-input" accept=".json,application/json" aria-label="Backup file" onChange={restore} disabled={busy} />
            <span className="sp-drop-empty">
              <span className="sp-empty-icon"><IconUpload size={20} /></span>
              <strong>{file || <>Choose a backup file, or <u>browse</u></>}</strong>
              <small>pvsrv-backup .json</small>
            </span>
          </label>
          {msg && (
            <div className={`sp-callout is-${msg.kind}`} role="status">
              {msg.kind === 'error' ? <IconAlert size={18} /> : <IconCheck size={18} />}<div><strong>{msg.text}</strong></div>
            </div>
          )}
        </div>

        <div className="sp-card sp-pad sp-setting sp-span-2">
          <div className="sp-setting-head">
            <span className="sp-setting-icon"><IconShield size={20} /></span>
            <div><h2 className="sp-card-title">Website services</h2><p className="sp-help">What the website runs on. Everything except email alerts is needed.</p></div>
          </div>
          <ServiceList status={status} />
          {status && !status.emailAlerts && (
            <p className="sp-help sp-gap-top">Email alerts are off: new enquiries still arrive here. To get an email for each one, add the RESEND_API_KEY, MAIL_FROM and NOTIFY_EMAIL settings in Cloudflare.</p>
          )}
        </div>

        <div className="sp-card sp-pad sp-setting sp-span-2">
          <div className="sp-account">
            <span className="sp-avatar is-lg hue-3" aria-hidden="true">{initials(me?.email)}</span>
            <div className="sp-account-text">
              <h2 className="sp-card-title">Signed in</h2>
              <span className="sp-cell-main">{me?.email}</span>
              <span className="sp-help">Sessions end after 12 hours. To change the password, update the ADMIN_PASSWORD_HASH secret in Cloudflare.</span>
            </div>
            <div className="sp-head-actions">
              <a className="sp-btn sp-btn-ghost" href="/" target="_blank" rel="noopener"><IconExternal size={16} /><span>View website</span></a>
              {logout && <button type="button" className="sp-btn sp-btn-ghost" onClick={logout}><IconLogout size={16} /><span>Sign out</span></button>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
