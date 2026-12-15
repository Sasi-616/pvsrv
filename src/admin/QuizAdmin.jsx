import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, StudioDialog, Tabs, SearchBox, Pager, usePaged, MiniStat,
  QUIZ_TOPICS, topicTitle, hueOf
} from './lib.jsx';
import { IconPen, IconTrash, IconClose, IconPlus, IconUpload, IconQuiz, IconCheck } from './icons.jsx';

const LETTER = i => String.fromCharCode(65 + i);
const DIFF = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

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
      if (correct < 0 || correct >= options.length) { toast('Mark the correct option.', 'error'); return; }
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
    <form id="quizForm" className="sp-dialog-form" onSubmit={save} noValidate>
      <div className="sp-dialog-body sp-quiz-form">
        <div className="sp-quiz-form-main">
          <div className="sp-field">
            <div className="sp-label-row"><label className="form-label" htmlFor="quizQuestion">Question</label><span className="sp-counter">{f.q.length} characters</span></div>
            <textarea className="admin-input sp-question-input" id="quizQuestion" {...bind('q')} required autoFocus placeholder="e.g. Which planet is known as the Red Planet?" />
          </div>
          {fmt !== 'qa' ? (
            <div id="quizOptionsBlock" className="sp-field">
              <div className="sp-label-row"><span className="form-label">Options</span><span className="sp-help">Choose the circle next to the correct answer</span></div>
              <div className="sp-options">
                {options.map((o, i) => (
                  <div className={`quiz-option-row sp-option${correct === i ? ' is-correct' : ''}`} key={i}>
                    <input type="radio" name="correct" aria-label={`Option ${LETTER(i)} is correct`} checked={correct === i} onChange={() => setCorrect(i)} />
                    <span className="sp-option-letter">{LETTER(i)}</span>
                    <input className="admin-input quiz-option-input" placeholder={`Option ${LETTER(i)}`} aria-label={`Option ${LETTER(i)}`} value={o}
                      onChange={e => setOptions(list => list.map((x, j) => (j === i ? e.target.value : x)))} />
                    {correct === i && <span className="sp-option-flag"><IconCheck size={13} />Correct</span>}
                    <button type="button" className="sp-icon-btn" aria-label={`Remove option ${LETTER(i)}`} onClick={() => removeOption(i)}><IconClose size={15} /></button>
                  </div>
                ))}
              </div>
              <button type="button" className="sp-btn sp-btn-soft sp-btn-sm" disabled={options.length >= 6} onClick={() => setOptions(o => [...o, ''])}><IconPlus size={14} /><span>Add option</span></button>
            </div>
          ) : (
            <div className="sp-field" id="quizAnswerBlock"><label className="form-label" htmlFor="quizAnswer">Answer</label><textarea className="admin-input" id="quizAnswer" {...bind('answerText')} placeholder="The answer visitors see when they reveal it" /></div>
          )}
          <div className="sp-field"><label className="form-label" htmlFor="quizExplain">Explanation <span className="sp-optional">optional</span></label><textarea className="admin-input" id="quizExplain" {...bind('explain')} placeholder="Why this is the answer. Shown after answering." /></div>
          <div className="sp-grid-2">
            <div className="sp-field"><label className="form-label" htmlFor="quizCategory">Topic</label>
              <input className="admin-input" id="quizCategory" {...bind('category')} list="quizCategoryList" required />
              <datalist id="quizCategoryList">{topics.map(c => <option key={c} value={c}>{topicTitle(c)}</option>)}</datalist>
              <p className="sp-help">Pick a topic or type a new one.</p></div>
            <div className="sp-field"><label className="form-label" htmlFor="quizSet">Quiz set <span className="sp-optional">optional</span></label><input className="admin-input" id="quizSet" {...bind('quizSet')} placeholder="e.g. October 2026" /></div>
            <div className="sp-field"><label className="form-label" htmlFor="quizDifficulty">Difficulty</label>
              <select className="admin-input" id="quizDifficulty" {...bind('difficulty')}><option value="">Not set</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></div>
            <div className="sp-field"><label className="form-label" htmlFor="quizStatus">Status</label>
              <select className="admin-input" id="quizStatus" {...bind('status')}><option value="published">Published</option><option value="draft">Draft (hidden)</option></select></div>
          </div>
        </div>
        <aside className="sp-quiz-preview" aria-label="Preview">
          <span className="sp-crumb">How visitors see it</span>
          <div className="sp-qp-card">
            <span className="sp-qp-chip">{fmt === 'qa' ? 'Question & Answer' : 'Multiple Choice'}</span>
            <p className="sp-qp-q">{f.q || 'Your question appears here'}</p>
            {fmt !== 'qa' ? (
              <div className="sp-qp-opts">
                {options.map((o, i) => <span key={i} className={correct === i ? 'is-correct' : ''}><b>{LETTER(i)}</b>{o || '…'}</span>)}
              </div>
            ) : <div className="sp-qp-answer">{f.answerText || 'The answer'}</div>}
            {f.explain && <p className="sp-qp-explain">{f.explain}</p>}
            <span className="sp-qp-topic">Topic: {topicTitle(f.category) || '—'}</span>
          </div>
        </aside>
      </div>
      <footer className="sp-dialog-foot">
        <button type="button" className="sp-btn sp-btn-ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="sp-btn sp-btn-primary" id="quizSaveBtn" disabled={busy}>{busy ? 'Saving…' : 'Save question'}</button>
      </footer>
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
  const base = useMemo(() => all.filter(x =>
    (filter.cat === 'all' || x.category === filter.cat) && (filter.st === 'all' || x.status === filter.st) &&
    (!filter.q || `${x.q} ${(x.options || []).join(' ')} ${x.answer} ${x.explain}`.toLowerCase().includes(filter.q.toLowerCase()))), [all, filter]);
  const rows = useMemo(() => base.filter(x => filter.fmt === 'all' || x.format === filter.fmt), [base, filter.fmt]);
  const paged = usePaged(rows, 25, JSON.stringify(filter));
  const setVal = (k, v) => { setFilter(f => ({ ...f, [k]: v })); setPicked(new Set()); };
  const setF = k => e => setVal(k, e.target.value);

  const del = async ids => {
    if (!ids.length || !confirm(ids.length === 1 ? 'Delete this question?' : `Delete ${ids.length} question(s)?`)) return;
    try {
      const r = await api('/api/quiz', { method: 'DELETE', body: { ids } });
      toast(`${r.deleted} deleted.`); setPicked(new Set()); reload(); refreshStatus();
    } catch (err) { toast(err.message, 'error'); }
  };
  const toggle = id => setPicked(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const shown = paged.slice;
  const usedTopics = new Set(all.map(q => q.category)).size;

  return (
    <section className="cms-tab-panel" id="panel-quiz">
      <PanelHeader title="Quizzes" lead={<>Two formats: <strong>multiple choice</strong> (question, options, correct answer) and <strong>question &amp; answer</strong> (question and its answer only).</>}>
        <Link className="sp-btn sp-btn-ghost sp-hide-sm" to="/admin/import"><IconUpload size={16} /><span>Bulk upload</span></Link>
        <button type="button" className="sp-btn sp-btn-ghost" id="newQaBtn" onClick={() => setDialog({ format: 'qa' })}><IconPlus size={16} /><span>Question &amp; answer</span></button>
        <button type="button" className="sp-btn sp-btn-primary" id="newMcqBtn" onClick={() => setDialog({ format: 'options' })}><IconPlus size={16} /><span>Multiple choice</span></button>
      </PanelHeader>

      <div className="sp-minis">
        <MiniStat label="Questions" value={all.length} />
        <MiniStat label="Multiple choice" value={all.filter(q => q.format !== 'qa').length} />
        <MiniStat label="Question & answer" value={all.filter(q => q.format === 'qa').length} />
        <MiniStat label="Topics" value={usedTopics} />
        <MiniStat label="Drafts" value={all.filter(q => q.status === 'draft').length} tone={all.some(q => q.status === 'draft') ? 'warn' : undefined} note="hidden from visitors" />
      </div>

      <div className="sp-card">
        <div className="sp-toolbar">
          <Tabs label="Format" value={filter.fmt} onChange={v => setVal('fmt', v)} items={[
            { id: 'all', label: 'All', count: base.length },
            { id: 'options', label: 'Multiple choice', count: base.filter(x => x.format !== 'qa').length },
            { id: 'qa', label: 'Q & A', count: base.filter(x => x.format === 'qa').length }
          ]} />
          <div className="sp-toolbar-right">
            <SearchBox id="quizSearch" value={filter.q} onChange={v => setVal('q', v)} placeholder="Search questions and answers…" label="Search questions" />
            <select className="sp-select" id="quizCategoryFilter" aria-label="Quiz topic" value={filter.cat} onChange={setF('cat')}>
              <option value="all">All topics</option>{topics.map(c => <option key={c} value={c}>{topicTitle(c)}</option>)}
            </select>
            <select className="sp-select" id="quizStatusFilter" aria-label="Status" value={filter.st} onChange={setF('st')}>
              <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Drafts</option>
            </select>
          </div>
        </div>

        {picked.size > 0 && (
          <div className="sp-bulkbar" role="region" aria-label="Selected questions">
            <span><b>{picked.size}</b> selected</span>
            <button type="button" className="sp-link-btn" onClick={() => setPicked(new Set())}>Clear</button>
            <button type="button" className="sp-btn sp-btn-danger sp-btn-sm" id="quizDeleteSelectedBtn" onClick={() => del([...picked])}><IconTrash size={14} /><span>Delete selected ({picked.size})</span></button>
          </div>
        )}

        <div className="table-responsive">
          <table className="sp-table sp-quiz-table">
            <thead><tr>
              <th className="col-check"><input type="checkbox" id="quizSelectAll" aria-label="Select all shown" checked={shown.length > 0 && shown.every(r => picked.has(r.id))}
                onChange={e => setPicked(e.target.checked ? new Set(shown.map(r => r.id)) : new Set())} /></th>
              <th>Question</th><th>Answer</th><th>Topic</th><th>Status</th><th className="ta-right">Actions</th>
            </tr></thead>
            <tbody id="quizTableBody">
              {loading && <EmptyRow cols={6}>Loading questions…</EmptyRow>}
              {error && <EmptyRow cols={6} title="Could not load questions">{error.message}</EmptyRow>}
              {data && !rows.length && <EmptyRow cols={6} icon={IconQuiz} title={all.length ? 'Nothing matches' : 'No questions yet'}>{all.length ? 'Try another search, topic or format.' : 'Add a question, or upload many from a spreadsheet.'}</EmptyRow>}
              {shown.map(x => (
                <tr key={x.id} className={picked.has(x.id) ? 'is-picked' : ''}>
                  <td className="col-check"><input type="checkbox" aria-label="Select question" checked={picked.has(x.id)} onChange={() => toggle(x.id)} /></td>
                  <td data-label="Question">
                    <button type="button" className="sp-q-text" onClick={() => setDialog({ question: x })}>{x.q}</button>
                    <div className="sp-q-meta">
                      <span className={`sp-fmt ${x.format === 'qa' ? 'is-qa' : ''}`}>{x.format === 'qa' ? 'Q & A' : `${x.options.length} options`}</span>
                      {x.difficulty && <span className={`sp-diff is-${x.difficulty}`}>{DIFF[x.difficulty] || x.difficulty}</span>}
                      {x.quizSet && <span className="sp-q-set">{x.quizSet}</span>}
                    </div>
                  </td>
                  <td data-label="Answer" className="sp-answer-cell">
                    {x.format === 'qa' ? <span className="sp-clamp-2">{x.answer}</span>
                      : <span className="sp-answer"><b>{LETTER(x.answer)}</b>{x.options[x.answer]}</span>}
                  </td>
                  <td data-label="Topic"><span className={`sp-chip hue-${hueOf(x.category)}`}>{topicTitle(x.category).replace(/ Quiz$/, '')}</span></td>
                  <td data-label="Status"><StatusBadge status={x.status} /></td>
                  <td data-label="Actions"><div className="table-actions ta-end">
                    <button type="button" className="btn-tbl-action edit" aria-label="Edit question" title="Edit" onClick={() => setDialog({ question: x })}><IconPen size={16} /></button>
                    <button type="button" className="btn-tbl-action delete" aria-label="Delete question" title="Delete" onClick={() => del([x.id])}><IconTrash size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager {...paged} noun="questions" />
      </div>
      <p className="sp-sr-only" id="quizCountLine">Showing {rows.length} of {all.length} questions.</p>

      <StudioDialog id="quizDialog" size="wide" open={Boolean(dialog)} onClose={() => setDialog(null)}
        title={dialog ? `${dialog.question ? 'Edit' : 'Add'} ${(dialog.question?.format || dialog.format) === 'qa' ? 'question & answer' : 'multiple-choice question'}` : ''}
        lead={(dialog?.question?.format || dialog?.format) === 'qa' ? 'Visitors think of the answer, then reveal it.' : 'Visitors pick one option and see if it is right.'}>
        {dialog && (
          <QuestionForm question={dialog.question} format={dialog.format} topics={topics}
            defaultCategory={filter.cat !== 'all' ? filter.cat : QUIZ_TOPICS[0]?.id || 'general'}
            onCancel={() => setDialog(null)} onDone={() => { setDialog(null); reload(); }} />
        )}
      </StudioDialog>
    </section>
  );
}
