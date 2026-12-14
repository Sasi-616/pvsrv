import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, StudioDialog, QUIZ_TOPICS, topicTitle } from './lib.jsx';
import { IconPen, IconTrash, IconClose } from './icons.jsx';

const LETTER = i => String.fromCharCode(65 + i);

function QuestionForm({ question, format, defaultCategory, topics, onDone, onCancel }) {
  const { toast, refreshStatus } = useStudio();
  const fmt = question ? question.format : format;
  const [f, setF] = useState({
    q: question?.q || '', answerText: fmt === 'qa' ? question?.answer || '' : '', explain: question?.explain || '',
    category: question?.category || defaultCategory, quizSet: question?.quizSet || '', difficulty: question?.difficulty || '', status: question?.status || 'published'
  });
  const [options, setOptions] = useState(fmt === 'qa' ? [] : question ? question.options : ['', '', '', '']);
  const [correct, setCorrect] = useState(fmt === 'qa' ? -1 : question ? question.answer : 0);
  const [busy, setBusy] = useState(false);
  const bind = k => ({ name: k, value: f[k], onChange: e => setF(p => ({ ...p, [k]: e.target.value })) });

  const save = async e => {
    e.preventDefault();
    const payload = { format: fmt, q: f.q.trim(), explain: f.explain.trim(), category: f.category.trim(), quizSet: f.quizSet.trim(), difficulty: f.difficulty, status: f.status };
    if (question) payload.id = question.id;
    if (!payload.q) { toast('Write the question.', 'error'); return; }
    if (fmt === 'qa') {
      payload.answer = f.answerText.trim();
      if (!payload.answer) { toast('Write the answer.', 'error'); return; }
    } else {
      payload.options = options.map(o => o.trim());
      payload.answer = correct;
      if (payload.options.some(o => !o)) { toast('Fill in every option, or remove the empty ones.', 'error'); return; }
      if (correct < 0 || correct >= options.length) { toast('Tick the correct option.', 'error'); return; }
    }
    setBusy(true);
    try { await api('/api/quiz', { method: 'POST', body: payload }); toast('Question saved.'); refreshStatus(); onDone(); }
    catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const removeOption = i => {
    if (options.length <= 2) { toast('A question needs at least 2 options.', 'error'); return; }
    setOptions(o => o.filter((_, j) => j !== i));
    setCorrect(c => (c === i ? 0 : c > i ? c - 1 : c));
  };

  return (
    <form id="quizForm" className="studio-form" onSubmit={save} noValidate>
      <div className="form-group"><label className="form-label" htmlFor="quizQuestion">Question</label><textarea className="admin-input" id="quizQuestion" {...bind('q')} required autoFocus /></div>
      {fmt !== 'qa' ? (
        <div id="quizOptionsBlock">
          <label className="form-label">Options (tick the correct one)</label>
          {options.map((o, i) => (
            <div className="studio-upload-line quiz-option-row" key={i}>
              <input type="radio" name="correct" aria-label={`Option ${LETTER(i)} is correct`} checked={correct === i} onChange={() => setCorrect(i)} />
              <input className="admin-input quiz-option-input" placeholder={`Option ${LETTER(i)}`} aria-label={`Option ${LETTER(i)}`} value={o}
                onChange={e => setOptions(list => list.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" className="btn-tbl-action delete" aria-label="Remove option" onClick={() => removeOption(i)}><IconClose size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn-action-secondary studio-small-btn studio-gap-bottom" disabled={options.length >= 6} onClick={() => setOptions(o => [...o, ''])}>+ Add option</button>
        </div>
      ) : (
        <div className="form-group" id="quizAnswerBlock"><label className="form-label" htmlFor="quizAnswer">Answer</label><textarea className="admin-input" id="quizAnswer" {...bind('answerText')} /></div>
      )}
      <div className="form-group"><label className="form-label" htmlFor="quizExplain">Explanation (optional)</label><textarea className="admin-input" id="quizExplain" {...bind('explain')} /></div>
      <div className="studio-grid-2">
        <div className="form-group"><label className="form-label" htmlFor="quizCategory">Topic</label>
          <input className="admin-input" id="quizCategory" {...bind('category')} list="quizCategoryList" required />
          <datalist id="quizCategoryList">{topics.map(c => <option key={c} value={c}>{topicTitle(c)}</option>)}</datalist></div>
        <div className="form-group"><label className="form-label" htmlFor="quizSet">Quiz set (optional)</label><input className="admin-input" id="quizSet" {...bind('quizSet')} placeholder="e.g. October 2026" /></div>
        <div className="form-group"><label className="form-label" htmlFor="quizDifficulty">Difficulty</label>
          <select className="admin-input" id="quizDifficulty" {...bind('difficulty')}><option value="">—</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>
        <div className="form-group"><label className="form-label" htmlFor="quizStatus">Status</label>
          <select className="admin-input" id="quizStatus" {...bind('status')}><option value="published">Published</option><option value="draft">Draft (hidden)</option></select></div>
      </div>
      <div className="studio-actions">
        <button type="button" className="btn-action-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-action-primary" id="quizSaveBtn" disabled={busy}>{busy ? 'Saving…' : 'Save question'}</button>
      </div>
    </form>
  );
}

export default function QuizAdmin() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/quiz?all=1');
  const [filter, setFilter] = useState({ q: '', cat: 'all', fmt: 'all', st: 'all' });
  const [picked, setPicked] = useState(new Set());
  const [dialog, setDialog] = useState(null); // { format } or { question }
  const [params, setParams] = useSearchParams();
  // /admin/quiz?new=mcq or ?new=qa (from the studio's New menu) opens the add-question form
  useEffect(() => {
    const n = params.get('new');
    if (n) { setDialog({ format: n === 'qa' ? 'qa' : 'options' }); setParams({}, { replace: true }); }
  }, [params, setParams]);
  const all = data?.questions || [];
  const topics = useMemo(() => [...new Set(QUIZ_TOPICS.map(t => t.id).concat(all.map(q => q.category)))].sort(), [all]);
  const rows = useMemo(() => all.filter(x =>
    (filter.cat === 'all' || x.category === filter.cat) && (filter.fmt === 'all' || x.format === filter.fmt) && (filter.st === 'all' || x.status === filter.st) &&
    (!filter.q || `${x.q} ${(x.options || []).join(' ')} ${x.answer} ${x.explain}`.toLowerCase().includes(filter.q.toLowerCase()))), [all, filter]);
  const setF = k => e => { setFilter(f => ({ ...f, [k]: e.target.value })); setPicked(new Set()); };

  const del = async ids => {
    if (!ids.length || !confirm(ids.length === 1 ? 'Delete this question?' : `Delete ${ids.length} question(s)?`)) return;
    try {
      const r = await api('/api/quiz', { method: 'DELETE', body: { ids } });
      toast(`${r.deleted} deleted.`); setPicked(new Set()); reload(); refreshStatus();
    } catch (err) { toast(err.message, 'error'); }
  };
  const toggle = id => setPicked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  return (
    <section className="cms-tab-panel" id="panel-quiz">
      <PanelHeader title="Quizzes" lead={<>Two formats: <strong>multiple choice</strong> (question, options, correct answer) and <strong>question &amp; answer</strong> (question and its answer only).</>}>
        <button type="button" className="btn-action-primary" id="newMcqBtn" onClick={() => setDialog({ format: 'options' })}>+ Multiple choice</button>
        <button type="button" className="btn-action-secondary" id="newQaBtn" onClick={() => setDialog({ format: 'qa' })}>+ Question &amp; answer</button>
      </PanelHeader>
      <div className="studio-filters">
        <input type="search" className="admin-input grow" id="quizSearch" placeholder="Search questions…" aria-label="Search questions" value={filter.q} onChange={setF('q')} />
        <select className="admin-input" id="quizCategoryFilter" aria-label="Quiz topic" value={filter.cat} onChange={setF('cat')}>
          <option value="all">All topics</option>{topics.map(c => <option key={c} value={c}>{topicTitle(c)}</option>)}
        </select>
        <select className="admin-input" id="quizFormatFilter" aria-label="Format" value={filter.fmt} onChange={setF('fmt')}>
          <option value="all">Both formats</option><option value="options">Multiple choice</option><option value="qa">Question &amp; answer</option>
        </select>
        <select className="admin-input" id="quizStatusFilter" aria-label="Status" value={filter.st} onChange={setF('st')}>
          <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option>
        </select>
        <button type="button" className="btn-action-secondary btn-danger-soft studio-small-btn" id="quizDeleteSelectedBtn" disabled={!picked.size} onClick={() => del([...picked])}>
          {picked.size ? `Delete selected (${picked.size})` : 'Delete selected'}
        </button>
      </div>
      <div className="cms-card">
        <div className="table-responsive">
          <table className="cms-table">
            <thead><tr>
              <th className="col-check"><input type="checkbox" id="quizSelectAll" aria-label="Select all shown" checked={rows.length > 0 && rows.every(r => picked.has(r.id))}
                onChange={e => setPicked(e.target.checked ? new Set(rows.map(r => r.id)) : new Set())} /></th>
              <th>Question</th><th>Answer</th><th>Topic</th><th>Status</th><th className="ta-right">Actions</th>
            </tr></thead>
            <tbody id="quizTableBody">
              {loading && <EmptyRow cols={6}>Loading…</EmptyRow>}
              {error && <EmptyRow cols={6}>{error.message}</EmptyRow>}
              {data && !rows.length && <EmptyRow cols={6}>{all.length ? 'Nothing matches these filters.' : 'No questions yet.'}</EmptyRow>}
              {rows.map(x => (
                <tr key={x.id}>
                  <td><input type="checkbox" aria-label="Select question" checked={picked.has(x.id)} onChange={() => toggle(x.id)} /></td>
                  <td><div className="table-item-title wrap">{x.q}</div>
                    <div className="table-item-slug">{x.format === 'qa' ? 'Question & answer' : `${x.options.length} options`}{x.quizSet && ` · ${x.quizSet}`}{x.difficulty && ` · ${x.difficulty}`}</div></td>
                  <td className="wrap cell-answer">{x.format === 'qa' ? x.answer : x.options[x.answer]}</td>
                  <td><span className="badge-category">{topicTitle(x.category)}</span></td>
                  <td><StatusBadge status={x.status} /></td>
                  <td><div className="table-actions ta-end">
                    <button type="button" className="btn-tbl-action edit" aria-label="Edit question" onClick={() => setDialog({ question: x })}><IconPen size={16} /></button>
                    <button type="button" className="btn-tbl-action delete" aria-label="Delete question" onClick={() => del([x.id])}><IconTrash size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="studio-hint" id="quizCountLine">Showing {rows.length} of {all.length} questions.</p>
      <StudioDialog id="quizDialog" open={Boolean(dialog)} onClose={() => setDialog(null)}
        title={dialog ? `${dialog.question ? 'Edit' : 'Add'} ${(dialog.question?.format || dialog.format) === 'qa' ? 'question & answer' : 'multiple-choice question'}` : ''}>
        {dialog && (
          <QuestionForm question={dialog.question} format={dialog.format} topics={topics}
            defaultCategory={filter.cat !== 'all' ? filter.cat : QUIZ_TOPICS[0]?.id || 'general'}
            onCancel={() => setDialog(null)} onDone={() => { setDialog(null); reload(); }} />
        )}
      </StudioDialog>
    </section>
  );
}
