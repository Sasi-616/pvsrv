import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { urls } from '../../shared/registry.js';
import { api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, UploadField, CONTENT_SECTIONS, sectionTitle, categoryTitle, today } from './lib.jsx';
import { fmtDate, slugify } from '../lib/format.js';
import { IconPen, IconTrash, IconExternal } from './icons.jsx';

export default function Posts() {
  const { toast, refreshStatus } = useStudio();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { data, error, loading, reload } = useAdmin('/api/content?all=1&limit=1000');
  const [q, setQ] = useState('');
  const sec = params.get('section') || 'all';
  const [st, setSt] = useState('all');
  const posts = data?.items || [];
  const rows = useMemo(() => posts.filter(p =>
    (sec === 'all' || p.section === sec) && (st === 'all' || p.status === st) &&
    (!q || [p.title, p.author, p.tags.join(' '), p.excerpt].join(' ').toLowerCase().includes(q.toLowerCase()))), [posts, sec, st, q]);

  const remove = async p => {
    if (!confirm(`Delete “${p.title}”? This cannot be undone.`)) return;
    try { await api('/api/content?id=' + encodeURIComponent(p.id), { method: 'DELETE' }); toast('Deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };

  return (
    <section className="cms-tab-panel" id="panel-posts">
      <PanelHeader title="Stories & Articles" lead="Stories, blog articles, publications, knowledge, videos, community updates, gallery and Who's Who.">
        <button type="button" className="btn-action-primary" id="newPostBtn" onClick={() => navigate('/admin/posts/new' + (sec !== 'all' ? `?section=${sec}` : ''))}>+ New Story / Article</button>
      </PanelHeader>
      <div className="studio-filters">
        <input type="search" className="admin-input grow" id="postSearch" placeholder="Search by title, tag or author…" aria-label="Search posts" value={q} onChange={e => setQ(e.target.value)} />
        <select className="admin-input" id="postSectionFilter" aria-label="Section" value={sec}
          onChange={e => setParams(e.target.value === 'all' ? {} : { section: e.target.value }, { replace: true })}>
          <option value="all">All sections</option>
          {CONTENT_SECTIONS.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <select className="admin-input" id="postStatusFilter" aria-label="Status" value={st} onChange={e => setSt(e.target.value)}>
          <option value="all">All statuses</option><option value="published">Published</option><option value="scheduled">Scheduled</option><option value="draft">Drafts</option>
        </select>
      </div>
      <div className="cms-card">
        <div className="table-responsive">
          <table className="cms-table">
            <thead><tr><th>Title</th><th>Section / Category</th><th>Status</th><th>Date</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="postsTableBody">
              {loading && <EmptyRow cols={5}>Loading…</EmptyRow>}
              {error && <EmptyRow cols={5}>{error.message}</EmptyRow>}
              {data && !rows.length && <EmptyRow cols={5}>{posts.length ? 'Nothing matches these filters.' : 'No stories or articles yet. Press “New Story / Article”, or use Bulk Upload.'}</EmptyRow>}
              {rows.map(p => (
                <tr key={p.id}>
                  <td><div className="table-item-title">{p.title}</div><div className="table-item-slug">/{p.slug}</div></td>
                  <td><span className="badge-category">{sectionTitle(p.section)}</span><div className="table-item-slug">{categoryTitle(p.section, p.category)}</div></td>
                  <td><StatusBadge status={p.status} />{p.featured && <> <span className="badge-category">Featured</span></>}</td>
                  <td>{fmtDate(p.date, true)}</td>
                  <td><div className="table-actions ta-end">
                    <Link className="btn-tbl-action edit" to={`/admin/posts/${p.id}`} title="Edit" aria-label={`Edit ${p.title}`} data-edit-post={p.id}><IconPen size={16} /></Link>
                    <a className="btn-tbl-action" href={urls.item(p.section, p.category, p.slug)} target="_blank" rel="noopener" title="View on website" aria-label={`View ${p.title}`}><IconExternal size={16} /></a>
                    <button type="button" className="btn-tbl-action delete" title="Delete" aria-label={`Delete ${p.title}`} onClick={() => remove(p)}><IconTrash size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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

export function PostEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast, refreshStatus } = useStudio();
  const [f, setF] = useState(EMPTY);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    setLoadError(null);
    if (!id) {
      const sec = CONTENT_SECTIONS.find(s => s.id === params.get('section'));
      setF({ ...EMPTY, date: today(), placement: sec ? `${sec.id}/${sec.categories[0].id}` : '' });
      setSlugTouched(false);
      setSaved(null);
      return;
    }
    api('/api/content?id=' + encodeURIComponent(id)).then(({ item }) => {
      setF({
        ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map(k => [k, item[k] ?? EMPTY[k]])),
        placement: `${item.section}/${item.category}`, tags: item.tags.join(', '),
        date: /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : '', featured: item.featured
      });
      setSlugTouched(true);
      setSaved(item);
    }).catch(setLoadError);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setF(prev => {
    const next = { ...prev, [k]: v };
    if (k === 'title' && !slugTouched) next.slug = slugify(v);
    return next;
  });
  const bind = k => ({ name: k, value: f[k], onChange: e => { if (k === 'slug') setSlugTouched(true); set(k, e.target.value); } });

  const save = async e => {
    e?.preventDefault();
    const [section, category] = f.placement.split('/');
    if (!section || !category) { toast('Choose where the post appears.', 'error'); return; }
    if (!f.title.trim()) { toast('Give the post a title.', 'error'); return; }
    const payload = {
      section, category, title: f.title.trim(), slug: f.slug.trim() || slugify(f.title), subtitle: f.subtitle, excerpt: f.excerpt, body: f.body,
      image: f.image.trim(), videoUrl: f.videoUrl.trim(), author: f.author.trim(), tags: f.tags, readTime: f.readTime.trim(), ageGroup: f.ageGroup.trim(),
      date: f.date, status: f.status, featured: f.featured
    };
    if (saved) payload.id = saved.id;
    setBusy(true);
    try {
      const { item } = await api('/api/content', { method: 'POST', body: payload });
      toast(item.status === 'published' ? 'Published. It is live on the website.' : 'Saved.');
      setSaved(item);
      setF(prev => ({ ...prev, slug: item.slug }));
      setSlugTouched(true);
      refreshStatus();
      if (!id) navigate(`/admin/posts/${item.id}`, { replace: true });
    } catch (err) { toast(err.message, 'error'); }
    finally { setBusy(false); }
  };

  const remove = async () => {
    if (!confirm(`Delete “${saved.title}”? This cannot be undone.`)) return;
    try { await api('/api/content?id=' + encodeURIComponent(saved.id), { method: 'DELETE' }); toast('Deleted.'); refreshStatus(); navigate('/admin/posts'); }
    catch (err) { toast(err.message, 'error'); }
  };

  if (loadError) return <section className="cms-tab-panel"><PanelHeader title="Post not found" lead={loadError.message}><Link className="btn-action-secondary" to="/admin/posts">Back to list</Link></PanelHeader></section>;
  const isVideo = f.placement.startsWith('videos/');

  return (
    <section className="cms-tab-panel" id="panel-editor">
      <PanelHeader id="editorHeading" title={saved ? `Edit: ${saved.title}` : "New story or article"} lead="Write in plain paragraphs (a blank line starts a new paragraph) or paste HTML. Unsafe code is removed when saved.">
        <Link className="btn-action-secondary" to="/admin/posts">Back to list</Link>
        <button type="button" className="btn-action-primary" id="editorSaveBtn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      </PanelHeader>
      <form id="postForm" className="studio-form" onSubmit={save} noValidate>
        <div className="studio-editor-grid">
          <div>
            <div className="studio-grid-2">
              <div className="form-group">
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
              <div className="form-group">
                <label className="form-label" htmlFor="postStatus">Status</label>
                <select className="admin-input" id="postStatus" {...bind('status')}>
                  <option value="published">Published</option><option value="draft">Draft (hidden)</option><option value="scheduled">Scheduled (goes live on its date)</option>
                </select>
              </div>
            </div>
            <div className="form-group"><label className="form-label" htmlFor="postTitle">Title</label><input className="admin-input" id="postTitle" {...bind('title')} required maxLength={300} autoFocus /></div>
            <div className="studio-grid-2">
              <div className="form-group"><label className="form-label" htmlFor="postSlug">Web address (slug)</label><input className="admin-input" id="postSlug" {...bind('slug')} placeholder="made from the title" /></div>
              <div className="form-group"><label className="form-label" htmlFor="postDate">Date</label><input className="admin-input" id="postDate" type="date" {...bind('date')} /></div>
            </div>
            <div className="form-group"><label className="form-label" htmlFor="postSubtitle">Subtitle</label><input className="admin-input" id="postSubtitle" {...bind('subtitle')} maxLength={500} /></div>
            <div className="form-group"><label className="form-label" htmlFor="postExcerpt">Short summary (shown on cards)</label><textarea className="admin-input" id="postExcerpt" {...bind('excerpt')} maxLength={1000} /></div>
            <div className="form-group"><label className="form-label" htmlFor="postBody">Full text</label><textarea className="admin-input body-input" id="postBody" {...bind('body')} /></div>
            <div className="form-group">
              <label className="form-label" htmlFor="postImage">{isVideo ? 'Thumbnail image' : 'Cover image'}</label>
              <UploadField id="postImage" name="image" value={f.image} onChange={v => set('image', v)} placeholder="/media/… or https://…" meta={{ category: 'Cover image' }} />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="postVideo">Video link (YouTube or Vimeo){isVideo ? '' : ', optional'}</label>
              <input className="admin-input" id="postVideo" {...bind('videoUrl')} placeholder="https://www.youtube.com/watch?v=…" />
            </div>
            <div className="studio-grid-2">
              <div className="form-group"><label className="form-label" htmlFor="postAuthor">Author</label><input className="admin-input" id="postAuthor" {...bind('author')} placeholder="PVS Ravindra Varma" /></div>
              <div className="form-group"><label className="form-label" htmlFor="postTags">Tags (comma separated)</label><input className="admin-input" id="postTags" {...bind('tags')} /></div>
              <div className="form-group"><label className="form-label" htmlFor="postReadTime">{isVideo ? 'Duration (e.g. 12:34)' : 'Read time'}</label><input className="admin-input" id="postReadTime" {...bind('readTime')} placeholder={isVideo ? '12:34' : 'worked out automatically'} /></div>
              <div className="form-group"><label className="form-label" htmlFor="postAgeGroup">Age group (stories)</label><input className="admin-input" id="postAgeGroup" {...bind('ageGroup')} placeholder="e.g. Ages 6–10" /></div>
            </div>
            <label className="checkbox-label"><input type="checkbox" id="postFeatured" checked={f.featured} onChange={e => set('featured', e.target.checked)} /> <span>Feature this item (shown first on its page)</span></label>
          </div>
          <div>
            <label className="form-label">Preview</label>
            <div className="studio-preview" id="postPreview">
              <h2 className="studio-preview-title">{f.title || 'Untitled'}</h2>
              {f.image && <img src={f.image} alt="" className="studio-preview-img" />}
              <div dangerouslySetInnerHTML={{ __html: previewHtml(f.body) }} />
            </div>
            <p className="studio-hint">The website removes scripts and unsafe links when the post is saved, so the live page can differ slightly from this preview.</p>
            {saved && (
              <div className="studio-actions ta-start">
                <a className="btn-action-secondary" id="postViewLink" href={urls.item(saved.section, saved.category, saved.slug)} target="_blank" rel="noopener">View on website</a>
                <button type="button" className="btn-action-secondary btn-danger-soft" id="postDeleteBtn" onClick={remove}>Delete</button>
              </div>
            )}
          </div>
        </div>
      </form>
    </section>
  );
}
