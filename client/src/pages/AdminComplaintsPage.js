import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAllComplaints, updateComplaintStatus, deleteComplaint } from '../hooks/api';
import toast from 'react-hot-toast';
import { Search, Filter, Eye, Edit2, Trash2, X, Save, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const STATUSES = ['', 'Submitted', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITIES = ['', 'High', 'Medium', 'Low'];
const ISSUE_TYPES = ['', 'pothole', 'garbage', 'electric', 'tree', 'water', 'road', 'building', 'other'];
const DEPARTMENTS = [
  'Road Department', 'Sanitation Department', 'Electricity Department',
  'Forest & Municipal Department', 'Water Supply Department',
  'Building & Infrastructure Department', 'General Municipal Department'
];

const PRIORITY_COLOR = { High: 'var(--danger)', Medium: 'var(--warning)', Low: 'var(--success)' };
const STATUS_COLOR = {
  'Submitted': 'var(--accent)', 'In Progress': 'var(--warning)',
  'Resolved': 'var(--success)', 'Rejected': 'var(--danger)'
};

function UpdateModal({ complaint, onClose, onSave }) {
  const [form, setForm] = useState({
    status: complaint.status,
    department: complaint.department,
    assignedTo: complaint.assignedTo || '',
    comment: ''
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(complaint._id, form);
      onClose();
    } finally { setSaving(false); }
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }}>
      <div className="card fade-in" style={{ width: '100%', maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18 }}>
            Update Complaint
          </h3>
          <button className="btn btn-secondary btn-sm" style={{ padding: '4px 8px' }} onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div style={{ marginBottom: 12, padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)', fontSize: 13 }}>
          <span style={{ color: 'var(--text-muted)' }}>Complaint: </span>
          <span style={{ color: 'var(--accent)', fontWeight: 700, fontFamily: 'monospace' }}>{complaint.complaintId}</span>
          <span style={{ color: 'var(--text-muted)', margin: '0 8px' }}>·</span>
          <span style={{ textTransform: 'capitalize', color: 'var(--text-secondary)' }}>{complaint.issueType}</span>
        </div>

        <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-input" value={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.value }))}>
            {['Submitted', 'In Progress', 'Resolved', 'Rejected'].map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Department</label>
          <select className="form-input" value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))}>
            {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label">Assigned To (Officer/Team)</label>
          <input type="text" className="form-input" placeholder="e.g., Field Team 3, Officer Raju"
            value={form.assignedTo} onChange={e => setForm(p => ({ ...p, assignedTo: e.target.value }))} />
        </div>

        <div className="form-group">
          <label className="form-label">Update Comment</label>
          <textarea className="form-input" placeholder="Add a note about this status update..."
            value={form.comment} onChange={e => setForm(p => ({ ...p, comment: e.target.value }))}
            style={{ minHeight: 80 }} />
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <div className="spinner spinner-sm" /> : <><Save size={15} /> Save Changes</>}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminComplaintsPage() {
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', priority: '', issueType: '', search: '' });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [editComplaint, setEditComplaint] = useState(null);

  const fetchComplaints = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 15, ...filters };
      Object.keys(params).forEach(k => !params[k] && delete params[k]);
      params.page = page;
      const { data } = await getAllComplaints(params);
      setComplaints(data.complaints);
      setPagination(data.pagination);
    } catch { toast.error('Failed to load complaints'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchComplaints(1); }, [filters]);

  const handleUpdateStatus = async (id, updateData) => {
    try {
      await updateComplaintStatus(id, updateData);
      toast.success('Complaint updated successfully');
      fetchComplaints(pagination.page);
    } catch { toast.error('Update failed'); }
  };

  const handleDelete = async (id, complaintId) => {
    if (!window.confirm(`Delete complaint ${complaintId}? This cannot be undone.`)) return;
    try {
      await deleteComplaint(id);
      toast.success('Complaint deleted');
      fetchComplaints(pagination.page);
    } catch { toast.error('Delete failed'); }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>All Complaints</h1>
        <p>Review, filter, and manage all civic complaints.</p>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: 24 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <Filter size={16} color="var(--text-muted)" />
          <div style={{ position: 'relative', flex: '1 1 200px' }}>
            <Search size={15} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input type="text" className="form-input" placeholder="Search ID or description..." style={{ paddingLeft: 36 }}
              value={filters.search} onChange={e => setFilters(p => ({ ...p, search: e.target.value }))} />
          </div>
          <select className="form-input" style={{ flex: '0 0 160px' }} value={filters.status}
            onChange={e => setFilters(p => ({ ...p, status: e.target.value }))}>
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
          <select className="form-input" style={{ flex: '0 0 150px' }} value={filters.priority}
            onChange={e => setFilters(p => ({ ...p, priority: e.target.value }))}>
            {PRIORITIES.map(p => <option key={p} value={p}>{p || 'All Priorities'}</option>)}
          </select>
          <select className="form-input" style={{ flex: '0 0 150px' }} value={filters.issueType}
            onChange={e => setFilters(p => ({ ...p, issueType: e.target.value }))}>
            {ISSUE_TYPES.map(t => <option key={t} value={t}>{t ? t.charAt(0).toUpperCase() + t.slice(1) : 'All Types'}</option>)}
          </select>
          <span style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            {pagination.total} total
          </span>
        </div>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /><p>Loading...</p></div>
      ) : complaints.length === 0 ? (
        <div className="empty-state card"><h3>No complaints found</h3><p>Try adjusting your filters.</p></div>
      ) : (
        <>
          <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Image</th>
                    <th>Type</th>
                    <th>User</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Department</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map(c => (
                    <tr key={c._id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 700, fontSize: 12 }}>{c.complaintId}</td>
                      <td>
                        <img
                          src={`http://localhost:5000${c.imageUrl}`}
                          alt={c.issueType}
                          style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }}
                          onError={e => e.target.src = 'https://via.placeholder.com/44/111c2e/38bdf8?text=?'}
                        />
                      </td>
                      <td style={{ textTransform: 'capitalize', fontSize: 13 }}>{c.issueType}</td>
                      <td style={{ fontSize: 13 }}>
                        <div style={{ fontWeight: 500 }}>{c.user?.name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{c.user?.email}</div>
                      </td>
                      <td>
                        <span style={{ color: PRIORITY_COLOR[c.priority], fontWeight: 700, fontSize: 12 }}>● {c.priority}</span>
                      </td>
                      <td>
                        <span style={{
                          padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 600,
                          background: `${STATUS_COLOR[c.status]}18`, color: STATUS_COLOR[c.status]
                        }}>{c.status}</span>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 160 }}>
                        <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.department}</div>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-sm btn-secondary" style={{ padding: '5px 8px' }} onClick={() => navigate(`/complaints/${c._id}`)} title="View">
                            <Eye size={14} />
                          </button>
                          <button className="btn btn-sm btn-secondary" style={{ padding: '5px 8px', color: 'var(--accent)' }} onClick={() => setEditComplaint(c)} title="Edit">
                            <Edit2 size={14} />
                          </button>
                          <button className="btn btn-sm" style={{ padding: '5px 8px', background: 'var(--danger-dim)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.2)' }} onClick={() => handleDelete(c._id, c.complaintId)} title="Delete">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
              <button className="btn btn-secondary btn-sm" disabled={pagination.page === 1}
                onClick={() => fetchComplaints(pagination.page - 1)}>
                <ChevronLeft size={14} />
              </button>
              <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button className="btn btn-secondary btn-sm" disabled={pagination.page === pagination.pages}
                onClick={() => fetchComplaints(pagination.page + 1)}>
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </>
      )}

      {editComplaint && (
        <UpdateModal
          complaint={editComplaint}
          onClose={() => setEditComplaint(null)}
          onSave={handleUpdateStatus}
        />
      )}
    </div>
  );
}
