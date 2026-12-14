import { useState } from 'react';
import { useStudio, PanelHeader, postInBatches } from './lib.jsx';
import { ServiceList } from './Dashboard.jsx';

export default function Settings() {
  const { toast, status, refreshStatus } = useStudio();
  const [msg, setMsg] = useState('');

  const restore = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data || !/^pvsrv-backup/.test(data.format || '')) throw new Error('This is not a website backup file.');
      const parts = [
        ['books', '/api/books', (data.books || []).map(b => ({ ...b, id: undefined }))],
        ['stories & articles', '/api/content', (data.content || []).map(c => ({ ...c, id: undefined }))],
        ['quiz questions', '/api/quiz', data.quiz || []]
      ];
      if (!confirm(`Restore ${parts.map(p => p[2].length + ' ' + p[0]).join(', ')}? Existing entries with the same address are updated.`)) return;
      const lines = [];
      for (const [label, path, items] of parts) {
        if (!items.length) continue;
        const r = await postInBatches(path, items, 200, (n, t) => setMsg(`Restoring ${label}: ${n} of ${t}…`));
        lines.push(`${label}: ${r.created} added, ${r.updated} updated`);
      }
      setMsg('Restore finished. ' + (lines.join('; ') || 'Nothing to restore.'));
      toast('Restore finished.');
      refreshStatus();
    } catch (err) {
      setMsg('');
      toast(err.message, 'error');
    } finally { e.target.value = ''; }
  };

  return (
    <section className="cms-tab-panel" id="panel-settings">
      <PanelHeader title="Backup & Settings" lead="Download a copy of everything, or restore one." />
      <div className="studio-grid-2">
        <div className="cms-card studio-pad">
          <h2 className="cms-card-title">Backup</h2>
          <p className="studio-hint studio-gap-bottom">A JSON file with every book, story, article, quiz question, enquiry, subscriber and the list of uploaded files (the files themselves stay in R2).</p>
          <a className="btn-action-primary" href="/api/export" download>Download backup</a>
        </div>
        <div className="cms-card studio-pad">
          <h2 className="cms-card-title">Restore</h2>
          <p className="studio-hint studio-gap-bottom">Choose a backup file. Books, stories, articles and quiz questions in it are added or updated; nothing is deleted.</p>
          <input type="file" className="admin-input" accept=".json,application/json" aria-label="Backup file" onChange={restore} />
          <p className="studio-progress" role="status">{msg}</p>
        </div>
        <div className="cms-card studio-pad">
          <h2 className="cms-card-title">Website services</h2>
          <ServiceList status={status} />
        </div>
      </div>
    </section>
  );
}
