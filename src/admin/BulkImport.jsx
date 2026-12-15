import { useRef, useState } from 'react';
import { ApiError } from '../lib/api.js';
import { fmtSize } from '../lib/format.js';
import { api, useStudio, PanelHeader, downloadFile, toCsv, CONTENT_SECTIONS, QUIZ_TOPICS } from './lib.jsx';
import { TYPES, readFile, checkRows, loadXlsx } from './importTypes.js';
import { IconQuiz, IconPen, IconBook, IconDownload, IconSheet, IconUpload, IconCheck, IconAlert, IconClose } from './icons.jsx';

const KINDS = [
  { id: 'quiz', title: 'Quiz questions', text: 'Multiple choice and question & answer, any topic.', Icon: IconQuiz, required: ['category', 'question', 'option_a + option_b + correct, or answer'] },
  { id: 'content', title: 'Stories, articles & videos', text: 'Anything in a website section: blogs, stories, videos…', Icon: IconPen, required: ['section', 'category', 'title'] },
  { id: 'books', title: 'Books', text: 'Titles, synopsis, chapters, covers and PDFs.', Icon: IconBook, required: ['title'] }
];

export default function BulkImport() {
  const { toast, refreshStatus } = useStudio();
  const [kind, setKind] = useState('quiz');
  const [rows, setRows] = useState([]);
  const [file, setFile] = useState(null);
  const [summary, setSummary] = useState(null); // { kind: 'ok'|'error'|'info', text, extra }
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [drag, setDrag] = useState(false);
  const [onlyBad, setOnlyBad] = useState(false);
  const fileRef = useRef(null);
  const t = TYPES[kind];
  const bad = rows.filter(r => r.error).length;
  const meta = KINDS.find(k => k.id === kind);

  const clearFile = () => { setRows([]); setFile(null); setSummary(null); setProgress(0); setOnlyBad(false); if (fileRef.current) fileRef.current.value = ''; };
  const pickKind = k => { setKind(k); clearFile(); };

  const load = async chosen => {
    if (!chosen) return;
    setFile(chosen);
    setProgress(0);
    try {
      const checked = checkRows(kind, await readFile(chosen));
      setRows(checked);
      const n = checked.filter(r => r.error).length;
      setOnlyBad(n > 0);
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
    setProgress(0);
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
        setProgress(Math.round((done / list.length) * 100));
      }
      setSummary({ kind: 'ok', text: `Done: ${total.created} added, ${total.updated} updated.` });
      toast(`Uploaded ${done} ${t.label}.`);
      refreshStatus();
      setRows([]);
      setFile(null);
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

  const shownRows = rows.map((r, i) => ({ ...r, line: i + 2 })).filter(r => !onlyBad || r.error);
  const step = rows.length ? 3 : file ? 3 : 1;

  return (
    <section className="cms-tab-panel" id="panel-import">
      <PanelHeader title="Bulk Upload" lead="Add many quiz questions, stories, articles, videos or books at once from a spreadsheet (Excel .xlsx or .csv) or a JSON file. Rows that already exist are updated, not duplicated." />

      <ol className="sp-steps" aria-label="Steps">
        <li className={step >= 1 ? 'is-on' : ''}><span>1</span>Choose what to upload</li>
        <li className={step >= 1 ? 'is-on' : ''}><span>2</span>Fill in the template</li>
        <li className={step >= 3 ? 'is-on' : ''}><span>3</span>Check and upload</li>
      </ol>

      <div className="sp-card sp-pad">
        <h2 className="sp-card-title"><span className="sp-step-num">1</span>What are you uploading?</h2>
        <div className="sp-kinds" role="radiogroup" aria-label="What are you uploading" id="importType">
          {KINDS.map(k => (
            <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} data-import-kind={k.id}
              className={`sp-kind${kind === k.id ? ' active' : ''}`} onClick={() => pickKind(k.id)}>
              <span className="sp-kind-icon"><k.Icon size={20} /></span>
              <strong>{k.title}</strong>
              <span>{k.text}</span>
              {kind === k.id && <span className="sp-kind-tick"><IconCheck size={13} /></span>}
            </button>
          ))}
        </div>
      </div>

      <div className="sp-card sp-pad">
        <div className="sp-card-head">
          <h2 className="sp-card-title"><span className="sp-step-num">2</span>Get the template for {meta.title.toLowerCase()}</h2>
          <div className="sp-head-actions">
            <button type="button" className="sp-btn sp-btn-ghost" onClick={csvTemplate}><IconDownload size={16} /><span>CSV template</span></button>
            <button type="button" className="sp-btn sp-btn-soft" onClick={xlsxTemplate}><IconSheet size={16} /><span>Excel template</span></button>
          </div>
        </div>
        <p className="sp-help">One row per item. Keep the column names in the first row. The Excel template has a second sheet listing the allowed values.</p>
        <div className="sp-columns">
          {t.columns.map(c => <code key={c} className={meta.required.some(r => r.split(/[ +,]/).includes(c)) ? 'is-required' : ''}>{c}</code>)}
        </div>
        <p className="sp-help"><b>Required:</b> {meta.required.join(' · ')}. Everything else is optional.</p>
      </div>

      <div className="sp-card sp-pad">
        <h2 className="sp-card-title"><span className="sp-step-num">3</span>Upload the file</h2>
        <label className={`sp-drop${drag ? ' is-drag' : ''}${file ? ' has-file' : ''}`}
          onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files?.[0]; if (f) load(f); }}>
          <input ref={fileRef} type="file" id="importFile" className="sp-file-input" accept=".csv,.xlsx,.xls,.json,text/csv,application/json"
            aria-label="Spreadsheet file" onChange={e => load(e.target.files[0])} />
          {file ? (
            <span className="sp-drop-file">
              <span className="sp-kind-icon"><IconSheet size={20} /></span>
              <span><strong>{file.name}</strong><small>{fmtSize(file.size)} · {rows.length} rows · choose again to replace</small></span>
              <button type="button" className="sp-icon-btn" aria-label="Remove file" onClick={e => { e.preventDefault(); clearFile(); }}><IconClose size={16} /></button>
            </span>
          ) : (
            <span className="sp-drop-empty">
              <span className="sp-empty-icon"><IconUpload size={22} /></span>
              <strong>Drop the file here, or <u>browse</u></strong>
              <small>.xlsx, .xls, .csv or .json</small>
            </span>
          )}
        </label>

        {summary && (
          <div id="importSummary" className={`sp-callout is-${summary.kind}`} role="status">
            {summary.kind === 'error' ? <IconAlert size={18} /> : summary.kind === 'ok' ? <IconCheck size={18} /> : <IconUpload size={18} />}
            <div>
              <strong>{summary.text}</strong>
              {summary.extra?.map((x, i) => <div key={i}>{x}</div>)}
            </div>
          </div>
        )}
        {busy && <div className="sp-progress" aria-label="Upload progress"><span style={{ width: `${progress}%` }} /></div>}

        {rows.length > 0 && (
          <>
            <div className="sp-preview-head">
              <div className="sp-preview-counts">
                <span className="sp-badge is-published"><span className="sp-badge-dot" />{rows.length - bad} ready</span>
                {bad > 0 && <span className="sp-badge is-bad"><span className="sp-badge-dot" />{bad} need fixing</span>}
              </div>
              {bad > 0 && (
                <label className="sp-check"><input type="checkbox" checked={onlyBad} onChange={e => setOnlyBad(e.target.checked)} /> Show only rows that need fixing</label>
              )}
            </div>
            <div className="table-responsive sp-preview-table">
              <table className="sp-table" id="importPreview">
                <thead><tr><th>Row</th><th>Item</th><th>Detail</th><th>Group</th><th>Check</th></tr></thead>
                <tbody>
                  {shownRows.slice(0, 500).map(p => {
                    const [a, b, c] = t.summary(p.row);
                    return (
                      <tr key={p.line} className={p.error ? 'is-bad' : ''}>
                        <td data-label="Row" className="sp-muted">{p.line}</td><td data-label="Item" className="wrap cell-wide">{a}</td><td data-label="Detail" className="wrap">{b}</td><td data-label="Group">{c}</td>
                        <td data-label="Check">{p.error ? <span className="sp-row-bad"><IconAlert size={14} />{p.error}</span> : <span className="sp-row-ok"><IconCheck size={14} />OK</span>}</td>
                      </tr>
                    );
                  })}
                  {shownRows.length > 500 && <tr><td colSpan={5} className="sp-muted">…and {shownRows.length - 500} more rows.</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div className="sp-form-foot">
          <span className="sp-help">{rows.length ? (bad ? 'Fix the flagged rows in your file, then choose it again.' : `Ready to add or update ${rows.length} ${t.label}.`) : 'Choose a file to see a preview before anything is saved.'}</span>
          <button type="button" className="sp-btn sp-btn-primary" id="importRunBtn" disabled={!rows.length || bad > 0 || busy} onClick={run}>
            <IconUpload size={16} /><span>{busy ? `Uploading… ${progress}%` : rows.length ? `Upload ${rows.length} ${t.label}` : 'Upload'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
