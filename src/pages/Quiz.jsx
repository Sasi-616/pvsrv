import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { section } from '../../shared/registry.js';
import { useApi, usePageMeta } from '../lib/hooks.js';
import { titleCase } from '../lib/format.js';
import { ErrorNote } from '../components/Blocks.jsx';
import '../styles/quiz.css';

const LABELS = {
  corporate: 'Corporate Leadership & HR', 'telugu-literature': 'Telugu Literature & Culture', science: 'Science & Ethics',
  sports: 'Sports & General', film: 'Film', 'hindu-mythology': 'Hindu Mythology', children: 'Children', global: 'Global Affairs'
};
// Registry quiz categories also name topics (e.g. /quiz?topic=film)
section('quiz').categories.forEach(c => { if (!LABELS[c.id] && c.type !== 'bank') LABELS[c.id] = c.title.replace(/ Quiz$/, ''); });
const ORDER = Object.keys(LABELS);
const catName = c => LABELS[c] || titleCase(c);
const isQA = q => q.format === 'qa' || !Array.isArray(q.options) || !q.options.length;
const FORMATS = [
  ['options', 'btnFmtOptions', 'Multiple Choice', 'Pick one of the options'],
  ['qa', 'btnFmtQA', 'Question & Answer', 'Think it through, then reveal'],
  ['all', 'btnFmtAll', 'Complete Bank', 'Every question, both kinds']
];
const LETTERS = 'ABCDEF';

const Tick = () => <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="4 10.5 8.5 15 16 6" /></svg>;
const Cross = () => <svg viewBox="0 0 20 20" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><line x1="5" y1="5" x2="15" y2="15" /><line x1="15" y1="5" x2="5" y2="15" /></svg>;
const Restart = () => <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>;

export default function Quiz() {
  usePageMeta('Quiz', 'Test your knowledge: multiple-choice and question-and-answer quizzes on leadership, culture, Telugu literature, science and more.');
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useApi('/api/quiz');
  const [format, setFormat] = useState(params.get('format') === 'qa' ? 'qa' : params.get('format') === 'all' ? 'all' : 'options');
  const topic = params.get('topic') || 'all';
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // question id -> chosen option index, or 'revealed'

  const all = useMemo(() => (data?.questions || []).filter(q => q.q && (isQA(q) || q.options.length)), [data]);
  const fmtOk = useMemo(() => q => format === 'all' || (format === 'qa') === isQA(q), [format]);
  const cats = useMemo(() => [...new Set(all.map(q => q.category || 'general'))]
    .sort((a, b) => ((ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99)) || a.localeCompare(b)), [all]);
  const counts = useMemo(() => {
    const n = {};
    all.filter(fmtOk).forEach(q => { n[q.category] = (n[q.category] || 0) + 1; });
    return n;
  }, [all, fmtOk]);
  const activeCat = cats.includes(topic) ? topic : 'all';

  const pool = useMemo(() => {
    const exact = all.filter(q => fmtOk(q) && (activeCat === 'all' || q.category === activeCat));
    return exact.length ? exact : all.filter(fmtOk);
  }, [all, fmtOk, activeCat]);

  useEffect(() => { setIndex(0); }, [format, activeCat]);

  const attempts = Object.keys(answers).length;
  const correct = all.filter(q => answers[q.id] === 'revealed' || (answers[q.id] != null && answers[q.id] === q.answer && !isQA(q))).length;
  const accuracy = attempts ? Math.round((correct / attempts) * 100) : 0;
  const doneInPool = pool.filter(q => answers[q.id] != null).length;

  const setTopic = c => {
    const n = new URLSearchParams(params);
    if (c === 'all') n.delete('topic'); else n.set('topic', c);
    setParams(n, { replace: true });
  };

  const item = pool[Math.min(index, pool.length - 1)];
  const chosen = item ? answers[item.id] : undefined;
  const answered = chosen != null;
  const isLast = item && index >= pool.length - 1;
  const answer = i => item && !answered && setAnswers(a => ({ ...a, [item.id]: i }));

  // Keyboard: A–D or 1–4 to answer, R to reveal, arrow keys to move.
  useEffect(() => {
    const onKey = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !item) return;
      const k = e.key.toLowerCase();
      if (!isQA(item)) {
        const i = '1234'.includes(k) ? Number(k) - 1 : 'abcd'.indexOf(k);
        if (k.length === 1 && i >= 0 && i < item.options.length) { answer(i); return; }
      } else if (k === 'r' && !answered) { setAnswers(a => ({ ...a, [item.id]: 'revealed' })); return; }
      if (e.key === 'ArrowRight' && !isLast) setIndex(i => i + 1);
      if (e.key === 'ArrowLeft' && index > 0) setIndex(i => i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  let empty = null;
  if (!loading && !error && !all.length) empty = 'No quiz questions have been published yet. Please check back soon.';
  else if (!loading && !error && !pool.length) empty = format === 'qa'
    ? 'No Question & Answer cards yet. Try Multiple Choice or the Complete Bank.'
    : 'No multiple-choice questions yet. Try Question & Answer or the Complete Bank.';

  const progress = pool.length ? ((index + 1) / pool.length) * 100 : 0;

  return (
    <div className="quiz-page">
      <section className="qz-hero">
        <div className="content-wrapper">
          <span className="section-label-gold">KNOWLEDGE CENTER</span>
          <h1 className="qz-title">Test What You Know</h1>
          <p className="qz-lead">Leadership, people and culture, Telugu classics, science and more. Choose a format and a topic, and see how you score.</p>
          <div className="qz-formats" role="group" aria-label="Quiz format">
            {FORMATS.map(([id, domId, label, hint]) => (
              <button type="button" key={id} id={domId} className={`qz-format${format === id ? ' active' : ''}`}
                aria-pressed={format === id} onClick={() => setFormat(id)}>
                <strong>{label}{id === 'all' && <> <span className="qz-format-count" id="totalBadgeCount">{all.length}</span></>}</strong>
                <span>{hint}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="qz-body">
        <div className="content-wrapper qz-layout">
          <aside className="qz-side">
            <div className="qz-panel qz-topics">
              <h2 className="qz-panel-title">Topics</h2>
              <div className="qz-topic-list" id="quizCatFilterBar">
                <button type="button" className={`quiz-cat-pill${activeCat === 'all' ? ' active' : ''}`} data-cat="all" onClick={() => setTopic('all')}>
                  <span>All Topics</span><em>{all.filter(fmtOk).length}</em>
                </button>
                {cats.map(c => (
                  <button type="button" key={c} data-cat={c} className={`quiz-cat-pill${activeCat === c ? ' active' : ''}`} onClick={() => setTopic(c)}>
                    <span>{catName(c)}</span><em>{counts[c] || 0}</em>
                  </button>
                ))}
              </div>
            </div>

            <div className="qz-panel qz-round">
              <div className="qz-round-head">
                <h2 className="qz-panel-title">Your Round</h2>
                <button type="button" className="qz-reset" id="btnResetQuiz" onClick={() => { setAnswers({}); setIndex(0); }}><Restart /><span>Reset</span></button>
              </div>
              <div className="qz-score">
                <strong id="activeScoreDisplay">{correct} / {attempts}</strong>
                <span>correct</span>
              </div>
              <div className="qz-meter" aria-hidden="true"><span style={{ width: `${accuracy}%` }} /></div>
              <dl className="qz-facts">
                <div><dt>Accuracy</dt><dd>{attempts ? `${accuracy}%` : '–'}</dd></div>
                <div><dt>In this set</dt><dd id="activePoolCount">{pool.length} Questions</dd></div>
                <div><dt>Answered</dt><dd>{doneInPool} of {pool.length}</dd></div>
              </dl>
              <p className="qz-keys">Keyboard: <kbd>A</kbd>–<kbd>D</kbd> to answer, <kbd>R</kbd> to reveal, <kbd>←</kbd> <kbd>→</kbd> to move.</p>
            </div>
          </aside>

          <div className="qz-main">
            {error && <ErrorNote error={error} onRetry={reload} />}
            <article className="qz-card" id="quizCardStage" aria-live="polite">
              <div className="qz-progress" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
              <div className="qz-card-head">
                <span className="qz-chip" id="cardFormatBadge">{item && isQA(item) ? 'Question & Answer' : 'Multiple Choice'}</span>
                <span className="qz-count" id="cardProgressBadge">
                  {item ? <><b>{String(index + 1).padStart(2, '0')}</b> / {String(pool.length).padStart(2, '0')}</> : 'No questions'}
                </span>
              </div>
              <h2 className={`qz-question${loading || empty ? ' is-muted' : ''}`} id="cardQuestionText">{loading ? 'Loading curated question…' : empty || item?.q}</h2>

              {item && !isQA(item) && (
                <div id="mcqOptionsWrap">
                  <div className="qz-options" id="mcqOptionsList">
                    {item.options.map((opt, i) => {
                      const state = answered && i === item.answer ? ' correct' : answered && i === chosen ? ' wrong' : answered ? ' dim' : '';
                      return (
                        <button type="button" key={i} className={`quiz-opt-btn${state}`} disabled={answered} onClick={() => answer(i)}>
                          <span className="quiz-opt-letter">{state === ' correct' ? <Tick /> : state === ' wrong' ? <Cross /> : LETTERS[i]}</span>
                          <span className="quiz-opt-text">{opt}</span>
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div className={`qz-feedback ${chosen === item.answer ? 'correct' : 'wrong'}`} id="mcqFeedbackBox">
                      <div className="qz-feedback-title">{chosen === item.answer ? 'Correct. Well done.' : `Not quite. The answer is ${LETTERS[item.answer]}.`}</div>
                      <p className="qz-feedback-text" id="mcqFeedbackText">{item.explain || 'Verified domain knowledge.'}</p>
                    </div>
                  )}
                </div>
              )}

              {item && isQA(item) && (
                <div id="qaBoxWrap" className="qz-qa">
                  {chosen !== 'revealed'
                    ? (
                      <div className="qz-qa-prompt">
                        <p>Take a moment to form your answer, then check it.</p>
                        <button type="button" className="qz-reveal" id="qaRevealBtn" onClick={() => setAnswers(a => ({ ...a, [item.id]: 'revealed' }))}>Reveal the answer</button>
                      </div>
                    )
                    : (
                      <div className="qz-qa-revealed" id="qaRevealedCard">
                        <span className="qz-qa-label">Answer</span>
                        <div className="qz-qa-answer" id="qaAnswerText">{item.answer}</div>
                        {item.explain && (
                          <div className="qz-qa-reason">
                            <span className="qz-qa-label">Why</span>
                            <div id="qaReasonText">{item.explain}</div>
                          </div>
                        )}
                      </div>
                    )}
                </div>
              )}

              {isLast && answered && pool.length > 1 && (
                <div className="qz-finish">
                  <div><strong>You have reached the end of this set.</strong><span>Score so far: {correct} of {attempts} correct.</span></div>
                  <button type="button" className="qz-reveal" onClick={() => setIndex(0)}>Back to question 1</button>
                </div>
              )}

              <footer className="qz-card-foot">
                <button type="button" className="qz-nav" id="btnCardPrev" disabled={!item || index === 0} onClick={() => setIndex(i => i - 1)}>← Previous</button>
                <div className="qz-topic" id="cardCategoryIndicator">{item ? `Topic: ${catName(item.category)}` : ''}</div>
                <button type="button" className="qz-nav qz-nav-next" id="btnCardNext" disabled={!item || isLast} onClick={() => setIndex(i => i + 1)}>Next →</button>
              </footer>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
}
