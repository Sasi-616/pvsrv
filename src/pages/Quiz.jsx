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
const FORMATS = { options: 'Option Quiz (MCQ)', qa: 'Question, Answer & Reason', all: 'Complete Knowledge Bank' };
const LETTERS = 'ABCDEF';

export default function Quiz() {
  usePageMeta('Quiz', 'Test your knowledge: multiple-choice and question-and-answer quizzes on leadership, culture, Telugu literature, science and more.');
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useApi('/api/quiz');
  const [format, setFormat] = useState(params.get('format') === 'qa' ? 'qa' : params.get('format') === 'all' ? 'all' : 'options');
  const topic = params.get('topic') || 'all';
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({}); // question id -> chosen option index, or 'revealed'

  const all = useMemo(() => (data?.questions || []).filter(q => q.q && (isQA(q) || q.options.length)), [data]);
  const cats = useMemo(() => [...new Set(all.map(q => q.category || 'general'))]
    .sort((a, b) => ((ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99)) || a.localeCompare(b)), [all]);
  const activeCat = cats.includes(topic) ? topic : 'all';

  const pool = useMemo(() => {
    const fmtOk = q => format === 'all' || (format === 'qa') === isQA(q);
    const exact = all.filter(q => fmtOk(q) && (activeCat === 'all' || q.category === activeCat));
    return exact.length ? exact : all.filter(fmtOk);
  }, [all, format, activeCat]);

  useEffect(() => { setIndex(0); }, [format, activeCat]);

  const attempts = Object.keys(answers).length;
  const correct = all.filter(q => answers[q.id] === 'revealed' || (answers[q.id] != null && answers[q.id] === q.answer && !isQA(q))).length;

  const setTopic = c => {
    const n = new URLSearchParams(params);
    if (c === 'all') n.delete('topic'); else n.set('topic', c);
    setParams(n, { replace: true });
  };

  const item = pool[Math.min(index, pool.length - 1)];
  const chosen = item ? answers[item.id] : undefined;
  let empty = null;
  if (!loading && !error && !all.length) empty = 'No quiz questions have been published yet. Please check back soon.';
  else if (!loading && !error && !pool.length) empty = format === 'qa'
    ? 'No Question & Answer cards yet. Try the Option Quiz or Complete Bank.'
    : 'No multiple-choice questions yet. Try Question & Answer or Complete Bank.';

  return (
    <div className="quiz-page">
      <section className="quiz-hero-header">
        <div className="content-wrapper">
          <span className="quiz-lead-pill">CURATED KNOWLEDGE BANK</span>
          <h1 className="quiz-page-title">Executive & Cultural Knowledge Center</h1>
          <p className="quiz-page-subtitle">Test and strengthen your insights across organizational leadership, human potential, Telugu classics, and universal ethics. Select your preferred format below:</p>
          <div className="quiz-format-bar" role="group" aria-label="Quiz format options">
            <button type="button" className={`quiz-format-btn${format === 'options' ? ' active' : ''}`} id="btnFmtOptions" onClick={() => setFormat('options')}><span>Option Quiz (MCQ)</span></button>
            <button type="button" className={`quiz-format-btn${format === 'qa' ? ' active' : ''}`} id="btnFmtQA" onClick={() => setFormat('qa')}><span>Question, Answer &amp; Reason</span></button>
            <button type="button" className={`quiz-format-btn${format === 'all' ? ' active' : ''}`} id="btnFmtAll" onClick={() => setFormat('all')}><span>Complete Bank (<span id="totalBadgeCount">{all.length}</span>)</span></button>
          </div>
          <div className="quiz-cats-bar" id="quizCatFilterBar">
            <button type="button" className={`quiz-cat-pill${activeCat === 'all' ? ' active' : ''}`} data-cat="all" onClick={() => setTopic('all')}>All Topics</button>
            {cats.map(c => (
              <button type="button" key={c} data-cat={c} className={`quiz-cat-pill${activeCat === c ? ' active' : ''}`} onClick={() => setTopic(c)}>{catName(c)}</button>
            ))}
          </div>
        </div>
      </section>

      <div className="quiz-stats-strip">
        <div className="stat-badge-group">
          <div className="stat-badge"><span>Active Mode</span><strong id="activeModeLabel" className="qz-gold">{FORMATS[format]}</strong></div>
          <div className="stat-badge"><span>Questions in Pool</span><strong id="activePoolCount">{pool.length} Questions</strong></div>
          <div className="stat-badge"><span>Score / Correct</span><strong id="activeScoreDisplay" className="qz-green">{correct} / {attempts}</strong></div>
        </div>
        <button type="button" className="btn-quiz-nav btn-quiz-reset" id="btnResetQuiz" onClick={() => { setAnswers({}); setIndex(0); }}><span>Reset Round</span></button>
      </div>

      <div className="quiz-card-container">
        {error && <ErrorNote error={error} onRetry={reload} />}
        <article className="quiz-main-card" id="quizCardStage">
          <div className="quiz-meta-line">
            <span className="quiz-tag-type" id="cardFormatBadge"><span>{item && isQA(item) ? 'Question, Answer & Reason' : 'Option Quiz (MCQ)'}</span></span>
            <span className="quiz-q-number" id="cardProgressBadge">{item ? `Question ${index + 1} of ${pool.length}` : 'No questions'}</span>
          </div>
          <h2 className="quiz-question-title" id="cardQuestionText">{loading ? 'Loading curated question…' : empty || item?.q}</h2>

          {item && !isQA(item) && (
            <div id="mcqOptionsWrap">
              <div className="quiz-options-list" id="mcqOptionsList">
                {item.options.map((opt, i) => {
                  const answered = chosen != null;
                  const cls = answered && i === item.answer ? ' correct' : answered && i === chosen ? ' wrong' : '';
                  return (
                    <button type="button" key={i} className={`quiz-opt-btn${cls}`} disabled={answered}
                      onClick={() => setAnswers(a => ({ ...a, [item.id]: i }))}>
                      <span className="quiz-opt-letter">{LETTERS[i]}</span><span className="quiz-opt-text">{opt}</span>
                    </button>
                  );
                })}
              </div>
              {chosen != null && (
                <div className={`quiz-feedback-box ${chosen === item.answer ? 'correct' : 'wrong'}`} id="mcqFeedbackBox" style={{ display: 'block' }}>
                  <div className="quiz-reason-title" id="mcqFeedbackTitle">{chosen === item.answer ? '✓ Correct Answer!' : `Verified Key: Option ${LETTERS[item.answer]}`}</div>
                  <p className="quiz-reason-text" id="mcqFeedbackText"><strong>Reason &amp; Context:</strong> {item.explain || 'Verified domain knowledge.'}</p>
                </div>
              )}
            </div>
          )}

          {item && isQA(item) && (
            <div id="qaBoxWrap" className="qa-mode-box">
              {chosen !== 'revealed'
                ? <button type="button" className="qa-reveal-btn" id="qaRevealBtn" onClick={() => setAnswers(a => ({ ...a, [item.id]: 'revealed' }))}><span>Reveal Verified Answer &amp; Reason →</span></button>
                : (
                  <div className="qa-revealed-card" id="qaRevealedCard" style={{ display: 'block' }}>
                    <div className="qa-answer-pill"><span id="qaAnswerText">{item.answer}</span></div>
                    {item.explain && (
                      <div className="qa-reason-box">
                        <strong className="qa-reason-label">Reason &amp; Detailed Explanation:</strong>
                        <div id="qaReasonText">{item.explain}</div>
                      </div>
                    )}
                  </div>
                )}
            </div>
          )}

          <footer className="quiz-card-footer">
            <button type="button" className="btn-quiz-nav" id="btnCardPrev" disabled={!item || index === 0} onClick={() => setIndex(i => i - 1)}>← Previous Question</button>
            <div className="quiz-topic-indicator" id="cardCategoryIndicator">{item ? `Topic: ${catName(item.category)}` : ''}</div>
            <button type="button" className="btn-quiz-nav btn-quiz-next" id="btnCardNext" disabled={!item || index >= pool.length - 1} onClick={() => setIndex(i => i + 1)}>Next Question →</button>
          </footer>
        </article>
      </div>
    </div>
  );
}
