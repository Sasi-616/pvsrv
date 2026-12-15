import { useMemo, useState } from 'react';
import {
  api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, Tabs, SearchBox, Pager, usePaged, MiniStat,
  downloadFile, toCsv, today, relTime, initials, hueOf
} from './lib.jsx';
import { fmtDateTime } from '../lib/format.js';
import { IconTrash, IconMail, IconDownload, IconInbox, IconUsers, IconReply } from './icons.jsx';

const INQ_STATUS = [['new', 'New'], ['responded', 'Responded'], ['archived', 'Archived']];

function Message({ text }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 180;
  return (
    <div className="sp-msg">
      <p className={`studio-inq-msg${open || !long ? '' : ' is-clamped'}`}>{text}</p>
      {long && <button type="button" className="sp-link-btn" onClick={() => setOpen(o => !o)}>{open ? 'Show less' : 'Read all'}</button>}
    </div>
  );
}

export function Inbox() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload, setData } = useAdmin('/api/inquiries');
  const [st, setSt] = useState('all');
  const [q, setQ] = useState('');
  const all = data?.inquiries || [];
  const rows = useMemo(() => all.filter(x => (st === 'all' || x.status === st) &&
    (!q || [x.name, x.email, x.phone, x.organization, x.designation, x.topic, x.message].join(' ').toLowerCase().includes(q.toLowerCase()))), [all, st, q]);
  const paged = usePaged(rows, 20, `${st}|${q}`);
  const n = s => all.filter(x => x.status === s).length;
  const week = all.filter(x => Date.now() - new Date(x.createdAt).getTime() < 7 * 864e5).length;

  const setStatus = async (item, status) => {
    try {
      await api('/api/inquiries?id=' + encodeURIComponent(item.id), { method: 'PATCH', body: { status } });
      setData(d => ({ ...d, inquiries: d.inquiries.map(x => (x.id === item.id ? { ...x, status } : x)) }));
      toast('Status updated.');
      refreshStatus();
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async item => {
    if (!confirm('Delete this enquiry?')) return;
    try { await api('/api/inquiries?id=' + encodeURIComponent(item.id), { method: 'DELETE' }); toast('Enquiry deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };

  return (
    <section className="cms-tab-panel" id="panel-inbox">
      <PanelHeader title="Enquiries" lead="Messages sent through the contact forms on the website. Mark each one as responded when you have replied.">
        <button type="button" className="sp-btn sp-btn-ghost" disabled={!all.length} onClick={() => downloadFile(`enquiries-${today()}.csv`,
          toCsv(all, ['createdAt', 'status', 'name', 'email', 'phone', 'organization', 'designation', 'topic', 'timeline', 'message']), 'text/csv')}>
          <IconDownload size={16} /><span>Download CSV</span>
        </button>
      </PanelHeader>

      <div className="sp-minis">
        <MiniStat label="Waiting for a reply" value={n('new')} tone={n('new') ? 'gold' : undefined} />
        <MiniStat label="Responded" value={n('responded')} tone="ok" />
        <MiniStat label="This week" value={week} note="last 7 days" />
        <MiniStat label="All time" value={all.length} />
      </div>

      <div className="sp-card">
        <div className="sp-toolbar">
          <Tabs label="Status" value={st} onChange={setSt} id="inboxStatusFilter" items={[
            { id: 'all', label: 'All', count: all.length }, ...INQ_STATUS.map(([id, label]) => ({ id, label, count: n(id) }))
          ]} />
          <div className="sp-toolbar-right"><SearchBox value={q} onChange={setQ} placeholder="Search name, email, message…" label="Search enquiries" /></div>
        </div>
        <div className="table-responsive">
          <table className="sp-table sp-inbox-table">
            <thead><tr><th>From</th><th>Message</th><th>Received</th><th>Status</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="inboxTableBody">
              {loading && <EmptyRow cols={5}>Loading enquiries…</EmptyRow>}
              {error && <EmptyRow cols={5} title="Could not load enquiries">{error.message}</EmptyRow>}
              {data && !rows.length && <EmptyRow cols={5} icon={IconInbox} title={all.length ? 'Nothing here' : 'No enquiries yet'}>{all.length ? 'No enquiries match this status or search.' : 'Messages from the contact form will appear here.'}</EmptyRow>}
              {paged.slice.map(x => (
                <tr key={x.id} className={x.status === 'new' ? 'is-new' : ''}>
                  <td data-label="From">
                    <div className="sp-person">
                      <span className={`sp-avatar hue-${hueOf(x.name)}`} aria-hidden="true">{initials(x.name)}</span>
                      <div>
                        <div className="sp-cell-main">{x.name}</div>
                        <a className="sp-cell-sub" href={`mailto:${x.email}`}>{x.email}</a>
                        {x.phone && <a className="sp-cell-sub" href={`tel:${x.phone.replace(/\s/g, '')}`}>{x.phone}</a>}
                        {(x.designation || x.organization) && <span className="sp-cell-sub">{[x.designation, x.organization].filter(Boolean).join(', ')}</span>}
                      </div>
                    </div>
                  </td>
                  <td data-label="Message" className="sp-msg-cell">
                    <div className="sp-msg-head"><span className="sp-chip">{x.topic}</span>{x.timeline && <span className="sp-cell-sub">Timeline: {x.timeline}</span>}</div>
                    <Message text={x.message} />
                  </td>
                  <td data-label="Received" className="sp-nowrap">
                    <span className="sp-cell-main" title={fmtDateTime(x.createdAt)}>{relTime(x.createdAt)}</span>
                    <span className="sp-cell-sub">{fmtDateTime(x.createdAt)}</span>
                  </td>
                  <td data-label="Status">
                    <select className={`sp-status-select is-${x.status}`} aria-label="Status" value={x.status} onChange={e => setStatus(x, e.target.value)}>
                      {INQ_STATUS.map(([s, l]) => <option key={s} value={s}>{l}</option>)}
                    </select>
                  </td>
                  <td data-label="Actions"><div className="table-actions ta-end">
                    <a className="sp-btn sp-btn-soft sp-btn-sm" href={`mailto:${x.email}?subject=${encodeURIComponent('Re: ' + x.topic)}&body=${encodeURIComponent(`Dear ${x.name},\n\nThank you for writing to us.\n\n`)}`} title="Reply by email">
                      <IconReply size={14} /><span>Reply</span>
                    </a>
                    <button type="button" className="btn-tbl-action delete" aria-label="Delete enquiry" title="Delete" onClick={() => remove(x)}><IconTrash size={16} /></button>
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager {...paged} noun="enquiries" />
      </div>
    </section>
  );
}

export function Subscribers() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/subscribers');
  const [q, setQ] = useState('');
  const subs = data?.subscribers || [];
  const rows = useMemo(() => subs.filter(s => !q || `${s.email} ${s.name || ''} ${s.source || ''}`.toLowerCase().includes(q.toLowerCase())), [subs, q]);
  const paged = usePaged(rows, 25, q);
  const month = subs.filter(s => Date.now() - new Date(s.createdAt).getTime() < 30 * 864e5).length;
  const sources = subs.reduce((m, s) => ({ ...m, [s.source || 'unknown']: (m[s.source || 'unknown'] || 0) + 1 }), {});
  const top = Object.entries(sources).sort((a, b) => b[1] - a[1])[0];

  const remove = async s => {
    if (!confirm(`Remove ${s.email} from the list?`)) return;
    try { await api('/api/subscribers?id=' + encodeURIComponent(s.id), { method: 'DELETE' }); toast('Subscriber removed.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };
  const copyAll = async () => {
    const list = subs.filter(s => s.status === 'active' || !s.status).map(s => s.email).join(', ');
    try { await navigator.clipboard.writeText(list); toast(`${subs.length} email addresses copied.`); } catch (e) { prompt('Copy these addresses:', list); }
  };

  return (
    <section className="cms-tab-panel" id="panel-subscribers">
      <PanelHeader title="Newsletter Subscribers" lead={'People who signed up for "The People-First Memo".'}>
        <button type="button" className="sp-btn sp-btn-ghost" disabled={!subs.length} onClick={copyAll}><IconMail size={16} /><span>Copy emails</span></button>
        <button type="button" className="sp-btn sp-btn-ghost" disabled={!subs.length} onClick={() => downloadFile(`subscribers-${today()}.csv`, toCsv(subs, ['email', 'name', 'status', 'source', 'createdAt']), 'text/csv')}>
          <IconDownload size={16} /><span>Download CSV</span>
        </button>
      </PanelHeader>

      <div className="sp-minis">
        <MiniStat label="Subscribers" value={subs.length} />
        <MiniStat label="Last 30 days" value={month} tone={month ? 'ok' : undefined} note="new sign-ups" />
        <MiniStat label="Top sign-up place" value={top ? top[0] : '—'} note={top ? `${top[1]} people` : undefined} />
      </div>

      <div className="sp-card">
        <div className="sp-toolbar">
          <span className="sp-toolbar-title">{rows.length} {rows.length === 1 ? 'person' : 'people'}</span>
          <div className="sp-toolbar-right"><SearchBox value={q} onChange={setQ} placeholder="Search email or source…" label="Search subscribers" /></div>
        </div>
        <div className="table-responsive">
          <table className="sp-table">
            <thead><tr><th>Subscriber</th><th>Signed up</th><th>From</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="subsTableBody">
              {loading && <EmptyRow cols={4}>Loading subscribers…</EmptyRow>}
              {error && <EmptyRow cols={4} title="Could not load subscribers">{error.message}</EmptyRow>}
              {data && !rows.length && <EmptyRow cols={4} icon={IconUsers} title={subs.length ? 'No match' : 'No subscribers yet'}>{subs.length ? 'Try another search.' : 'People who sign up on the website appear here.'}</EmptyRow>}
              {paged.slice.map(s => (
                <tr key={s.id}>
                  <td data-label="Subscriber">
                    <div className="sp-person">
                      <span className={`sp-avatar hue-${hueOf(s.email)}`} aria-hidden="true">{initials(s.name || s.email)}</span>
                      <div>
                        <a className="sp-cell-main" href={`mailto:${s.email}`}>{s.email}</a>
                        {s.name && <span className="sp-cell-sub">{s.name}</span>}
                      </div>
                      {s.status && s.status !== 'active' && <StatusBadge status={s.status} />}
                    </div>
                  </td>
                  <td data-label="Signed up" className="sp-nowrap"><span className="sp-cell-main">{relTime(s.createdAt)}</span><span className="sp-cell-sub">{fmtDateTime(s.createdAt)}</span></td>
                  <td data-label="From">{s.source ? <span className="sp-chip">{s.source}</span> : '—'}</td>
                  <td data-label="Actions"><div className="table-actions ta-end"><button type="button" className="btn-tbl-action delete" aria-label={`Remove ${s.email}`} title="Remove" onClick={() => remove(s)}><IconTrash size={16} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager {...paged} noun="subscribers" />
      </div>
    </section>
  );
}
