import { useRef, useState } from 'react';
import { ApiError } from '../lib/api.js';
import { api, useStudio, PanelHeader, downloadFile, toCsv, CONTENT_SECTIONS, QUIZ_TOPICS } from './lib.jsx';
import { TYPES, readFile, checkRows, loadXlsx } from './importTypes.js';

export default function BulkImport() {
  const { toast, refreshStatus } = useStudio();
  const [kind, setKind] = useState('quiz');
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null); // { kind: 'ok'|'error'|'info', text, extra }
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const t = TYPES[kind];
  const bad = rows.filter(r => r.error).length;

  const reset = k => { setKind(k); setRows([]); setSummary(null); if (fileRef.current) fileRef.current.value = ''; };

  const choose = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const checked = checkRows(kind, await readFile(file));
      setRows(checked);
      const n = checked.filter(r => r.error).length;
      setSummary(!checked.length ? { kind: 'info', text: 'The file has no rows under the header.' }
        : n ? { kind: 'error', text: `${checked.length} ${t.label} found. ${n} row(s) need fixing. Correct them in the file and choose it again.` }
          : { kind: 'ok', text: `${checked.length} ${t.label} found. All rows look fine.` });
    } catch (err) { setRows([]); setSummary({ kind: 'error', text: err.message }); }
  };

  const run = async () => {
    const list = rows.map(r => r.row);
    const total = { created: 0, updated: 0 };
    let done = 0;
    setBusy(true);
    try {
      for (let i = 0; i < list.length; i += t.batch) {
        const chunk = list.slice(i, i + t.batch);
        setSummary({ kind: 'info', text: `Uploading ${done + chunk.length} of ${list.length}…` });
        try {
          const r = await api(t.path, { method: 'POST', body: chunk });
          total.created += r.created; total.updated += r.updated;
        } catch (err) {
          // Row numbers from the API count from this batch; turn them into sheet rows
          const msgs = ((err instanceof ApiError && err.data?.errors) || [err.message])
            .map(m => String(m).replace(/^Row (\d+):/, (_, n) => `Sheet row ${Number(n) + i + 1}:`));
          throw Object.assign(new Error(msgs[0]), { all: msgs });
        }
        done += chunk.length;
      }
      setSummary({ kind: 'ok', text: `Done: ${total.created} added, ${total.updated} updated.` });
      toast(`Uploaded ${done} ${t.label}.`);
      refreshStatus();
      setRows([]);
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setSummary({
        kind: 'error', text: err.message, extra: [...(err.all || []).slice(1, 10),
          ...(done ? [`The first ${done} rows were saved; fix the file and upload it again (saved rows will be updated, not duplicated).`] : [])]
      });
    } finally { setBusy(false); }
  };

  const templateRows = () => t.examples.map(e => Object.fromEntries(t.columns.map(c => [c, e[c] ?? ''])));
  const csvTemplate = () => downloadFile(`template-${kind}.csv`, toCsv(templateRows(), t.columns), 'text/csv');
  const xlsxTemplate = async () => {
    try {
      const XLSX = await loadXlsx();
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(templateRows(), { header: t.columns }), 'Upload');
      const help = kind === 'content'
        ? CONTENT_SECTIONS.flatMap(s => s.categories.map(c => ({ section: s.id, category: c.id, appears_as: `${s.title} › ${c.title}` })))
        : kind === 'quiz' ? QUIZ_TOPICS.map(c => ({ category: c.id, topic: c.title }))
          : [{ status: 'published' }, { status: 'scheduled (shown as upcoming)' }, { status: 'draft (hidden)' }];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(help), 'Allowed values');
      XLSX.writeFile(wb, `template-${kind}.xlsx`);
    } catch (err) { toast(err.message, 'error'); }
  };

  return (
    <section className="cms-tab-panel" id="panel-import">
      <PanelHeader title="Bulk Upload" lead="Add many quiz questions, stories, articles, videos or books at once from a spreadsheet (Excel .xlsx or .csv) or a JSON file." />
      <div className="cms-card studio-pad-lg">
        <ol className="studio-steps">
          <li>Choose what you are uploading and download its template.</li>
          <li>Fill in one row per item. Keep the column names in the first row.</li>
          <li>Choose the file, check the preview, then press <strong>Upload</strong>. Rows that already exist are updated, not duplicated.</li>
        </ol>
        <div className="studio-filters">
          <select className="admin-input" id="importType" aria-label="What are you uploading" value={kind} onChange={e => reset(e.target.value)}>
            <option value="quiz">Quiz questions</option><option value="content">Stories, articles &amp; videos</option><option value="books">Books</option>
          </select>
          <button type="button" className="btn-action-secondary studio-small-btn" onClick={csvTemplate}>Download CSV template</button>
          <button type="button" className="btn-action-secondary studio-small-btn" onClick={xlsxTemplate}>Download Excel template</button>
        </div>
        <div className="studio-filters">
          <input ref={fileRef} type="file" id="importFile" className="admin-input grow" accept=".csv,.xlsx,.xls,.json,text/csv,application/json" aria-label="Spreadsheet file" onChange={choose} />
          <button type="button" className="btn-action-primary" id="importRunBtn" disabled={!rows.length || bad > 0 || busy} onClick={run}>{busy ? 'Uploading…' : 'Upload'}</button>
        </div>
        {summary && (
          <div id="importSummary" className="studio-progress" role="status">
            <span className={summary.kind === 'error' ? 'studio-row-error' : summary.kind === 'ok' ? 'studio-row-ok' : ''}>{summary.text}</span>
            {summary.extra?.map((x, i) => <div key={i}>{x}</div>)}
          </div>
        )}
        {rows.length > 0 && (
          <div className="table-responsive studio-gap-top">
            <table className="cms-table" id="importPreview">
              <thead><tr><th>Row</th><th>Item</th><th>Detail</th><th /><th>Check</th></tr></thead>
              <tbody>
                {rows.slice(0, 500).map((p, i) => {
                  const [a, b, c] = t.summary(p.row);
                  return (
                    <tr key={i}>
                      <td>{i + 2}</td><td className="wrap cell-wide">{a}</td><td className="wrap">{b}</td><td>{c}</td>
                      <td>{p.error ? <span className="studio-row-error">{p.error}</span> : <span className="studio-row-ok">OK</span>}</td>
                    </tr>
                  );
                })}
                {rows.length > 500 && <tr><td colSpan={5} className="studio-hint">…and {rows.length - 500} more rows.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
