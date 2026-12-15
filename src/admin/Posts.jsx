import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import {
  api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, UploadField, Tabs, SearchBox, Pager, usePaged,
  CONTENT_SECTIONS, sectionTitle, categoryTitle, today, relTime, hueOf
} from './lib.jsx';
import { fmtDate, slugify, embedUrl } from '../lib/format.js';
import { IconPen, IconTrash, IconExternal, IconPlus, IconUpload, IconStar, IconEye, IconLeft, IconClock, IconImage, IconLink } from './icons.jsx';

const SORTS = {
  newest: (a, b) => String(b.date).localeCompare(String(a.date)),
  oldest: (a, b) => String(a.date).localeCompare(String(b.date)),
  updated: (a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')),
  title: (a, b) => a.title.localeCompare(b.title)
};

function Thumb({ p }) {
  if (p.image) return <img src={p.image} alt="" className="sp-thumb" loading="lazy" />;
  return <span className={`sp-thumb sp-thumb-fallback hue-${hueOf(p.section)}`} aria-hidden="true">{sectionTitle(p.section).charAt(0)}</span>;
}

export default function Posts() {
  const { toast, refreshStatus } = useStudio();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useAdmin('/api/content?all=1&limit=1000');
  const [q, setQ] = useState('');
  const [st, setSt] = useState(() => params.get('status') || 'all');
  const [sort, setSort] = useState('newest');
  const sec = params.get('section') || 'all';
  const posts = data?.items || [];

  const inSection = useMemo(() => posts.filter(p => sec === 'all' || p.section === sec), [posts, sec]);
  const counts = useMemo(() => ({
    all: inSection.length,
    published: inSection.filter(p => p.status === 'published').length,
    draft: inSection.filter(p => p.status === 'draft').length,
    scheduled: inSection.filter(p => p.status === 'scheduled').length
  }), [inSection]);
  const rows = useMemo(() => inSection.filter(p => (st === 'all' || p.status === st) &&
    (!q || [p.title, p.author, p.tags.join(' '), p.excerpt, p.slug].join(' ').toLowerCase().includes(q.toLowerCase())))
    .sort(SORTS[sort]), [inSection, st, q, sort]);
  const paged = usePaged(rows, 20, `${sec}|${st}|${q}|${sort}`);

  const remove = async p => {
    if (!confirm(`Delete “${p.title}”? This cannot be undone.`)) return;
    try { await api('/api/content?id=' + encodeURIComponent(p.id), { method: 'DELETE' }); toast('Deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };

  const tabs = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'published', label: 'Published', count: counts.published },
    { id: 'draft', label: 'Drafts', count: counts.draft },
    ...(counts.scheduled ? [{ id: 'scheduled', label: 'Scheduled', count: counts.scheduled }] : [])
  ];

  return (
    <section className="cms-tab-panel" id="panel-posts">
      <PanelHeader title="Stories & Articles" lead="Stories, blog articles, publications, knowledge, videos, community updates, gallery and Who's Who.">
        <Link className="sp-btn sp-btn-ghost" to="/admin/import"><IconUpload size={16} /><span>Bulk upload</span></Link>
        <button type="button" className="sp-btn sp-btn-primary" id="newPostBtn" onClick={() => navigate('/admin/posts/new' + (sec !== 'all' ? `?section=${sec}` : ''))}>
          <IconPlus size={16} /><span>New post</span>
        </button>
      </PanelHeader>

      <div className="sp-card">
        <div className="sp-toolbar">
          <Tabs items={tabs} value={st} onChange={setSt} label="Status" />
          <div className="sp-toolbar-right">
            <SearchBox id="postSearch" value={q} onChange={setQ} placeholder="Search title, tag, author…" label="Search posts" />
            <select className="sp-select" id="postSectionFilter" aria-label="Section" value={sec}
              onChange={e => setParams(e.target.value === 'all' ? {} : { section: e.target.value }, { replace: true })}>
              <option value="all">All sections</option>
              {CONTENT_SECTIONS.map(s => <option key={s.id} value={s.id}>{s.title} ({posts.filter(p => p.section === s.id).length})</option>)}
            </select>
            <select className="sp-select" aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)}>
              <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
              <option value="updated">Recently edited</option><option value="title">Title A–Z</option>
            </select>
          </div>
        </div>
        <div className="table-responsive">
          <table className="sp-table">
            <thead><tr><th>Post</th><th>Section</th><th>Status</th><th>Date</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="postsTableBody">
              {loading && <EmptyRow cols={5}>Loading posts…</EmptyRow>}
              {error && <EmptyRow cols={5} title="Could not load posts">{error.message}</EmptyRow>}
              {data && !rows.length && (
                <EmptyRow cols={5} icon={IconPen} title={posts.length ? 'Nothing matches' : 'No posts yet'}
                  action={!posts.length && <button type="button" className="sp-btn sp-btn-primary" onClick={() => navigate('/admin/posts/new')}><IconPlus size={16} /><span>Write the first post</span></button>}>
                  {posts.length ? 'Try another search, status or section.' : 'Write a story or article, or add many at once with Bulk upload.'}
                </EmptyRow>
              )}
              {paged.slice.map(p => (
                <tr key={p.id}>
                  <td data-label="Post">
                    <div className="sp-item">
                      <Thumb p={p} />
                      <div className="sp-item-text">
                        <Link className="sp-item-title" to={`/admin/posts/${p.id}`}>{p.title}</Link>
                        <span className="sp-item-sub">{p.excerpt || '/' + p.slug}</span>
                      </div>
                    </div>
                  </td>
                  <td data-label="Section">
                    <span className={`sp-chip hue-${hueOf(p.section)}`}>{sectionTitle(p.section)}</span>
                    <span className="sp-cell-sub">{categoryTitle(p.section, p.category)}</span>
                  </td>
                  <td data-label="Status">
                    <div className="sp-status-cell">
                      <StatusBadge status={p.status} />
                      {p.featured && <span className="sp-featured" title="Featured: shown first on its page"><IconStar size={13} />Featured</span>}
                    </div>
                  </td>
                  <td data-label="Date" className="sp-nowrap">
                    <span className="sp-cell-main">{fmtDate(p.date, true) || '—'}</span>
                    {p.updatedAt && <span className="sp-cell-sub" title={new Date(p.updatedAt).toLocaleString('en-IN')}>Edited {relTime(p.updatedAt)}</span>}
                  </td>
                  <td data-label="Actions"><div className="table-actions ta-end">
                    <Link className="btn-tbl-action edit" to={`/admin/posts/${p.id}`} title="Edit" aria-label={`Edit ${p.title}`} data-edit-post={p.id}><IconPen size={16} /></Link>
                    <a className="btn-tbl-action" href={urls.item(p.section, p.category, p.slug)} target="_blank" rel="noopener" title="View on website" aria-label={`View ${p.title}`}><IconExternal size={16} /></a>
                    <button type="button" className="btn-tbl-action delete" title="Delete" aria-label={`Delete ${p.title}`} onClick={() => remove(p)}><IconTrash size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager {...paged} noun="posts" />
      </div>
    </section>
  );
}

const EMPTY = { placement: '', status: 'published', title: '', slug: '', date: '', subtitle: '', excerpt: '', body: '', image: '', videoUrl: '', author: '', tags: '', readTime: '', ageGroup: '', featured: false };

/** Plain text (blank line = new paragraph) or HTML -> safe preview markup. */
function previewHtml(raw) {
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const html = /<[a-z][\s\S]*>/i.test(raw) ? raw
    : raw.split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  tpl.content.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach(n => n.remove());
  tpl.content.querySelectorAll('*').forEach(n => Array.from(n.attributes).forEach(a => {
    if (/^on/i.test(a.name) || /^\s*(javascript|data):/i.test(a.value)) n.removeAttribute(a.name);
  }));
  return tpl.innerHTML;
}

const plainWords = raw => raw.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;

function Card({ title, children, className = '', aside }) {
  return (
    <div className={`sp-card sp-pad ${className}`}>
      {title && <div className="sp-card-head"><h2 className="sp-card-title">{title}</h2>{aside}</div>}
      {children}
    </div>
  );
}

export function PostEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast, refreshStatus } = useStudio();
  const [f, setF] = useState(EMPTY);
  const [clean, setClean] = useState(JSON.stringify(EMPTY));
  const [slugTouched, setSlugTouched] = useState(false);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [mode, setMode] = useState('write');
  const titleRef = useRef(null);

  useEffect(() => {
    setLoadError(null);
    setMode('write');
    if (!id) {
      const sec = CONTENT_SECTIONS.find(s => s.id === params.get('section'));
      const fresh = { ...EMPTY, date: today(), placement: sec ? `${sec.id}/${sec.categories[0].id}` : '' };
      setF(fresh); setClean(JSON.stringify(fresh));
      setSlugTouched(false);
      setSaved(null);
      setTimeout(() => titleRef.current?.focus(), 0);
      return;
    }
    api('/api/content?id=' + encodeURIComponent(id)).then(({ item }) => {
      const loaded = {
        ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map(k => [k, item[k] ?? EMPTY[k]])),
        placement: `${item.section}/${item.category}`, tags: item.tags.join(', '),
        date: /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : '', featured: item.featured
      };
      setF(loaded); setClean(JSON.stringify(loaded));
      setSlugTouched(true);
      setSaved(item);
    }).catch(setLoadError);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = JSON.stringify(f) !== clean;
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set = (k, v) => setF(prev => {
    const next = { ...prev, [k]: v };
    if (k === 'title' && !slugTouched) next.slug = slugify(v);
    return next;
  });
  const bind = k => ({ name: k, value: f[k], onChange: e => { if (k === 'slug') setSlugTouched(true); set(k, e.target.value); } });

  const save = useCallback(async e => {
    e?.preventDefault();
    const [section, category] = f.placement.split('/');
    if (!section || !category) { toast('Choose where the post appears.', 'error'); return; }
    if (!f.title.trim()) { toast('Give the post a title.', 'error'); titleRef.current?.focus(); return; }
    const payload = {
      section, category, title: f.title.trim(), slug: f.slug.trim() || slugify(f.title), subtitle: f.subtitle, excerpt: f.excerpt, body: f.body,
      image: f.image.trim(), videoUrl: f.videoUrl.trim(), author: f.author.trim(), tags: f.tags, readTime: f.readTime.trim(), ageGroup: f.ageGroup.trim(),
      date: f.date, status: f.status, featured: f.featured
    };
    if (saved) payload.id = saved.id;
    setBusy(true);
    try {
      const { item } = await api('/api/content', { method: 'POST', body: payload });
      toast(item.status === 'published' ? 'Published. It is live on the website.' : item.status === 'draft' ? 'Draft saved. It is hidden from visitors.' : 'Saved. It goes live on its date.');
      setSaved(item);
      const next = { ...f, slug: item.slug };
      setF(next); setClean(JSON.stringify(next));
      setSlugTouched(true);
      refreshStatus();
      if (!id) navigate(`/admin/posts/${item.id}`, { replace: true });
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  }, [f, saved, id, navigate, toast, refreshStatus]);

  // Ctrl/Cmd + S saves
  useEffect(() => {
    const onKey = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!busy) save(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save, busy]);

  const remove = async () => {
    if (!confirm(`Delete “${saved.title}”? This cannot be undone.`)) return;
    try { await api('/api/content?id=' + encodeURIComponent(saved.id), { method: 'DELETE' }); toast('Deleted.'); refreshStatus(); setClean(JSON.stringify(f)); navigate('/admin/posts'); }
    catch (err) { toast(err.message, 'error'); }
  };

  const words = useMemo(() => plainWords(f.body), [f.body]);
  const preview = useMemo(() => previewHtml(f.body), [f.body]);

  if (loadError) {
    return (
      <section className="cms-tab-panel" id="panel-editor">
        <PanelHeader title="Post not found" lead={loadError.message}><Link className="sp-btn sp-btn-ghost" to="/admin/posts">Back to posts</Link></PanelHeader>
      </section>
    );
  }

  const [section, category] = f.placement.split('/');
  const isVideo = section === 'videos';
  const isStory = section === 'stories';
  const liveUrl = section && category ? urls.item(section, category, f.slug || slugify(f.title) || 'your-post') : null;
  const thumb = f.image || (isVideo && (() => {
    const m = (embedUrl(f.videoUrl) || '').match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{6,})/);
    return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : '';
  })());
  const tags = f.tags.split(',').map(t => t.trim()).filter(Boolean);
  const stateLabel = busy ? 'Saving…' : dirty ? 'Unsaved changes' : saved ? `Saved ${relTime(saved.updatedAt || Date.now())}` : 'Not saved yet';

  return (
    <section className="cms-tab-panel" id="panel-editor">
      <div className="sp-editor-bar">
        <div className="sp-editor-bar-left">
          <Link to="/admin/posts" className="sp-icon-btn" aria-label="Back to posts" title="Back to posts"><IconLeft size={18} /></Link>
          <div>
            <span className="sp-crumb">Stories &amp; Articles{section ? ` · ${sectionTitle(section)}` : ''}</span>
            <h1 id="editorHeading" className="sp-editor-title">{saved ? `Edit: ${saved.title}` : 'New story or article'}</h1>
          </div>
        </div>
        <div className="sp-editor-bar-right">
          <span className={`sp-save-state${dirty ? ' is-dirty' : ''}`}><span className="sp-badge-dot" aria-hidden="true" />{stateLabel}</span>
          {saved && <a className="sp-btn sp-btn-ghost sp-hide-sm" href={urls.item(saved.section, saved.category, saved.slug)} target="_blank" rel="noopener"><IconEye size={16} /><span>View</span></a>}
          <button type="button" className="sp-btn sp-btn-primary" id="editorSaveBtn" onClick={save} disabled={busy} title="Save (Ctrl + S)">
            {busy ? 'Saving…' : f.status === 'published' ? (saved?.status === 'published' ? 'Update' : 'Publish') : 'Save'}
          </button>
        </div>
      </div>

      <form id="postForm" className="sp-editor" onSubmit={save} noValidate>
        <div className="sp-editor-main">
          <Card className="sp-writing">
            <input ref={titleRef} className="sp-title-input" id="postTitle" {...bind('title')} required maxLength={300} placeholder="Title" aria-label="Title" />
            <input className="sp-subtitle-input" id="postSubtitle" {...bind('subtitle')} maxLength={500} placeholder="Add a subtitle (optional)" aria-label="Subtitle" />
            <div className="sp-field">
              <div className="sp-label-row"><label className="form-label" htmlFor="postExcerpt">Short summary</label><span className="sp-counter">{f.excerpt.length}/1000</span></div>
              <textarea className="admin-input sp-excerpt" id="postExcerpt" {...bind('excerpt')} maxLength={1000} placeholder="One or two sentences shown on cards and in search results." />
            </div>
            <div className="sp-field">
              <div className="sp-label-row">
                <label className="form-label" htmlFor="postBody">Full text</label>
                <div className="sp-mini-tabs" role="tablist" aria-label="Editor view">
                  <button type="button" role="tab" aria-selected={mode === 'write'} className={mode === 'write' ? 'active' : ''} onClick={() => setMode('write')}><IconPen size={14} />Write</button>
                  <button type="button" role="tab" aria-selected={mode === 'preview'} className={mode === 'preview' ? 'active' : ''} onClick={() => setMode('preview')}><IconEye size={14} />Preview</button>
                </div>
              </div>
              <div className="sp-body-wrap">
                <textarea className="admin-input body-input sp-body" id="postBody" {...bind('body')} hidden={mode !== 'write'}
                  placeholder={'Start writing…\n\nLeave a blank line between paragraphs. HTML such as <h3>, <blockquote> and <ul> also works.'} />
                <div className={`sp-preview ia-prose${mode === 'preview' ? '' : ' is-hidden'}`} id="postPreview" aria-hidden={mode !== 'preview'}>
                  <h2 className="sp-preview-title">{f.title || 'Untitled'}</h2>
                  {f.subtitle && <p className="sp-preview-sub">{f.subtitle}</p>}
                  {thumb && <img src={thumb} alt="" className="sp-preview-img" />}
                  {f.body.trim() ? <div dangerouslySetInnerHTML={{ __html: preview }} /> : <p className="sp-muted">Nothing written yet.</p>}
                </div>
                <div className="sp-body-foot">
                  <span><b>{words.toLocaleString('en-IN')}</b> words</span>
                  <span><IconClock size={13} /> about {Math.max(1, Math.round(words / 200))} min read</span>
                  <span className="sp-hide-sm">Blank line = new paragraph · Unsafe code is removed on save · Ctrl + S saves</span>
                </div>
              </div>
            </div>
          </Card>

          <Card title={isVideo ? 'Video & thumbnail' : 'Cover image'}>
            <div className="sp-cover-row">
              <div className={`sp-cover-preview${thumb ? '' : ' is-empty'}`}>
                {thumb ? <img src={thumb} alt="Cover preview" /> : <span><IconImage size={22} /><br />No image yet. The website shows a designed panel instead.</span>}
              </div>
              <div className="sp-cover-fields">
                <div className="sp-field">
                  <label className="form-label" htmlFor="postImage">{isVideo ? 'Thumbnail image (optional for YouTube)' : 'Image'}</label>
                  <UploadField id="postImage" name="image" value={f.image} onChange={v => set('image', v)} placeholder="/media/… or https://…" meta={{ category: 'Cover image' }} />
                  <p className="sp-help">JPG, PNG or WebP up to 10 MB. Wide images (16:9) look best.</p>
                </div>
                <div className="sp-field">
                  <label className="form-label" htmlFor="postVideo">Video link (YouTube or Vimeo){isVideo ? '' : ', optional'}</label>
                  <input className="admin-input" id="postVideo" {...bind('videoUrl')} placeholder="https://www.youtube.com/watch?v=…" />
                  {f.videoUrl && <p className={`sp-help ${embedUrl(f.videoUrl) ? 'is-ok' : 'is-bad'}`}>{embedUrl(f.videoUrl) ? '✓ This link can be played on the site.' : 'This does not look like a YouTube or Vimeo link.'}</p>}
                </div>
              </div>
            </div>
          </Card>
        </div>

        <aside className="sp-editor-side">
          <Card title="Publish">
            <div className="sp-field">
              <label className="form-label" htmlFor="postStatus">Status</label>
              <select className="admin-input" id="postStatus" {...bind('status')}>
                <option value="published">Published: live now</option><option value="draft">Draft: hidden</option><option value="scheduled">Scheduled: goes live on its date</option>
              </select>
            </div>
            <div className="sp-field">
              <label className="form-label" htmlFor="postDate">Date</label>
              <input className="admin-input" id="postDate" type="date" {...bind('date')} />
            </div>
            <label className="sp-switch">
              <input type="checkbox" id="postFeatured" checked={f.featured} onChange={e => set('featured', e.target.checked)} />
              <span className="sp-switch-track" aria-hidden="true" />
              <span><strong>Feature this post</strong><small>Shown first on its page</small></span>
            </label>
            {saved && (
              <div className="sp-publish-meta">
                <div><span>Created</span><b>{saved.createdAt ? new Date(saved.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</b></div>
                <div><span>Last saved</span><b>{saved.updatedAt ? relTime(saved.updatedAt) : '—'}</b></div>
              </div>
            )}
            {saved && (
              <div className="sp-side-actions">
                <a className="sp-btn sp-btn-ghost sp-btn-block" id="postViewLink" href={urls.item(saved.section, saved.category, saved.slug)} target="_blank" rel="noopener"><IconExternal size={16} /><span>View on website</span></a>
                <button type="button" className="sp-btn sp-btn-danger sp-btn-block" id="postDeleteBtn" onClick={remove}><IconTrash size={16} /><span>Delete post</span></button>
              </div>
            )}
          </Card>

          <Card title="Placement">
            <div className="sp-field">
              <label className="form-label" htmlFor="postCategory">Where it appears</label>
              <select className="admin-input" id="postCategory" {...bind('placement')} required>
                <option value="">Choose a section and category…</option>
                {CONTENT_SECTIONS.map(s => (
                  <optgroup key={s.id} label={s.title}>
                    {s.categories.map(c => <option key={c.id} value={`${s.id}/${c.id}`}>{s.title} → {c.title}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="sp-field">
              <label className="form-label" htmlFor="postSlug">Web address</label>
              <input className="admin-input" id="postSlug" {...bind('slug')} placeholder="made from the title" />
              {liveUrl && <p className="sp-help sp-url"><IconLink size={13} />{liveUrl}</p>}
            </div>
          </Card>

          <Card title="Details">
            <div className="sp-field"><label className="form-label" htmlFor="postAuthor">Author</label><input className="admin-input" id="postAuthor" {...bind('author')} placeholder="PVS Ravindra Varma" /></div>
            <div className="sp-field">
              <label className="form-label" htmlFor="postTags">Tags</label>
              <input className="admin-input" id="postTags" {...bind('tags')} placeholder="Leadership, Culture" />
              {tags.length > 0 && <div className="sp-tag-list">{tags.map(t => <span key={t} className="sp-tag">{t}</span>)}</div>}
            </div>
            <div className="sp-grid-2">
              <div className="sp-field"><label className="form-label" htmlFor="postReadTime">{isVideo ? 'Duration' : 'Read time'}</label><input className="admin-input" id="postReadTime" {...bind('readTime')} placeholder={isVideo ? '12:34' : 'automatic'} /></div>
              <div className="sp-field"><label className="form-label" htmlFor="postAgeGroup">Age group</label><input className="admin-input" id="postAgeGroup" {...bind('ageGroup')} placeholder={isStory ? 'Ages 6–10' : 'stories only'} /></div>
            </div>
          </Card>

          <Card title="Search preview">
            <div className="sp-serp">
              <span className="sp-serp-url">{location.host}{liveUrl || '/…'}</span>
              <strong className="sp-serp-title">{f.title || 'Your title appears here'}</strong>
              <span className="sp-serp-text">{(f.excerpt || f.subtitle || 'Write a short summary to control what search engines and social posts show.').slice(0, 160)}</span>
            </div>
          </Card>
        </aside>
      </form>
    </section>
  );
}
