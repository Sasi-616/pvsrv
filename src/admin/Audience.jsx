import { useState } from 'react';
import { api, useAdmin, useStudio, PanelHeader, StatusBadge, EmptyRow, downloadFile, toCsv, today } from './lib.jsx';
import { fmtDateTime } from '../lib/format.js';
import { IconTrash, IconMail } from './icons.jsx';

export function Inbox() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload, setData } = useAdmin('/api/inquiries');
  const [st, setSt] = useState('all');
  const all = data?.inquiries || [];
  const rows = all.filter(q => st === 'all' || q.status === st);

  const setStatus = async (q, status) => {
    try {
      await api('/api/inquiries?id=' + encodeURIComponent(q.id), { method: 'PATCH', body: { status } });
      setData(d => ({ ...d, inquiries: d.inquiries.map(x => (x.id === q.id ? { ...x, status } : x)) }));
      toast('Status updated.');
      refreshStatus();
    } catch (err) { toast(err.message, 'error'); }
  };
  const remove = async q => {
    if (!confirm('Delete this enquiry?')) return;
    try { await api('/api/inquiries?id=' + encodeURIComponent(q.id), { method: 'DELETE' }); toast('Enquiry deleted.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };

  return (
    <section className="cms-tab-panel" id="panel-inbox">
      <PanelHeader title="Enquiries" lead="Messages sent through the contact forms on the website.">
        <button type="button" className="btn-action-secondary" onClick={() => downloadFile(`enquiries-${today()}.csv`,
          toCsv(all, ['createdAt', 'status', 'name', 'email', 'phone', 'organization', 'designation', 'topic', 'timeline', 'message']), 'text/csv')}>Download CSV</button>
      </PanelHeader>
      <div className="studio-filters">
        <select className="admin-input" id="inboxStatusFilter" aria-label="Status" value={st} onChange={e => setSt(e.target.value)}>
          <option value="all">All</option><option value="new">New</option><option value="responded">Responded</option><option value="archived">Archived</option>
        </select>
      </div>
      <div className="cms-card">
        <div className="table-responsive">
          <table className="cms-table">
            <thead><tr><th>From</th><th>Message</th><th>Received</th><th>Status</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="inboxTableBody">
              {loading && <EmptyRow cols={5}>Loading…</EmptyRow>}
              {error && <EmptyRow cols={5}>{error.message}</EmptyRow>}
              {data && !rows.length && <EmptyRow cols={5}>{all.length ? 'No enquiries with this status.' : 'No enquiries yet.'}</EmptyRow>}
              {rows.map(q => (
                <tr key={q.id}>
                  <td><div className="table-item-title">{q.name}</div>
                    <div className="table-item-slug"><a href={`mailto:${q.email}`}>{q.email}</a>{q.phone && ` · ${q.phone}`}</div>
                    <div className="table-item-slug">{[q.designation, q.organization].filter(Boolean).join(', ')}</div></td>
                  <td><span className="badge-category">{q.topic}</span>{q.timeline && <> <span className="studio-hint">{q.timeline}</span></>}
                    <div className="studio-inq-msg">{q.message}</div></td>
                  <td>{fmtDateTime(q.createdAt)}</td>
                  <td><select className="admin-input studio-small-btn" aria-label="Status" value={q.status} onChange={e => setStatus(q, e.target.value)}>
                    {['new', 'responded', 'archived'].map(s => <option key={s} value={s}>{s}</option>)}
                  </select></td>
                  <td><div className="table-actions ta-end">
                    <a className="btn-tbl-action" href={`mailto:${q.email}?subject=${encodeURIComponent('Re: ' + q.topic)}`} aria-label="Reply by email"><IconMail size={16} /></a>
                    <button type="button" className="btn-tbl-action delete" aria-label="Delete enquiry" onClick={() => remove(q)}><IconTrash size={16} /></button>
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

export function Subscribers() {
  const { toast, refreshStatus } = useStudio();
  const { data, error, loading, reload } = useAdmin('/api/subscribers');
  const subs = data?.subscribers || [];
  const remove = async s => {
    if (!confirm('Remove this subscriber?')) return;
    try { await api('/api/subscribers?id=' + encodeURIComponent(s.id), { method: 'DELETE' }); toast('Subscriber removed.'); reload(); refreshStatus(); }
    catch (err) { toast(err.message, 'error'); }
  };
  return (
    <section className="cms-tab-panel" id="panel-subscribers">
      <PanelHeader title="Newsletter Subscribers" lead={'People who signed up for "The People-First Memo".'}>
        <button type="button" className="btn-action-secondary" onClick={() => downloadFile(`subscribers-${today()}.csv`, toCsv(subs, ['email', 'name', 'status', 'source', 'createdAt']), 'text/csv')}>Download CSV</button>
      </PanelHeader>
      <div className="cms-card">
        <div className="table-responsive">
          <table className="cms-table">
            <thead><tr><th>Email</th><th>Signed up on</th><th>From page</th><th className="ta-right">Actions</th></tr></thead>
            <tbody id="subsTableBody">
              {loading && <EmptyRow cols={4}>Loading…</EmptyRow>}
              {error && <EmptyRow cols={4}>{error.message}</EmptyRow>}
              {data && !subs.length && <EmptyRow cols={4}>No subscribers yet.</EmptyRow>}
              {subs.map(s => (
                <tr key={s.id}>
                  <td><a href={`mailto:${s.email}`}>{s.email}</a>{s.status !== 'active' && <> <StatusBadge status={s.status} /></>}</td>
                  <td>{fmtDateTime(s.createdAt)}</td>
                  <td>{s.source}</td>
                  <td><div className="table-actions ta-end"><button type="button" className="btn-tbl-action delete" aria-label={`Remove ${s.email}`} onClick={() => remove(s)}><IconTrash size={16} /></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
