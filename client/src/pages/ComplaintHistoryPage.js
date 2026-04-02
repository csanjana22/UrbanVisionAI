import React, { useState, useEffect } from 'react';
import { getMyComplaints } from '../hooks/api';
import ComplaintCard from '../components/ComplaintCard';
import toast from 'react-hot-toast';
import { FileText, Search, Filter } from 'lucide-react';

const STATUSES = ['', 'Submitted', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITIES = ['', 'High', 'Medium', 'Low'];

export default function ComplaintHistoryPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', priority: '' });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

  const fetchComplaints = async (page = 1) => {
    setLoading(true);
    try {
      const params = { page, limit: 9 };
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      const { data } = await getMyComplaints(params);
      setComplaints(data.complaints);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchComplaints(1); }, [filters]);

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>My Complaints</h1>
        <p>Track and manage all your submitted civic issues.</p>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '16px 20px', marginBottom: 24, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <Filter size={16} color="var(--text-muted)" />
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', flex: 1 }}>
          <select className="form-input" style={{ width: 180 }} value={filters.status}
            onChange={(e) => setFilters(p => ({ ...p, status: e.target.value }))}>
            {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
          </select>
          <select className="form-input" style={{ width: 180 }} value={filters.priority}
            onChange={(e) => setFilters(p => ({ ...p, priority: e.target.value }))}>
            {PRIORITIES.map(p => <option key={p} value={p}>{p || 'All Priorities'}</option>)}
          </select>
        </div>
        <span style={{ fontSize: 13, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
          {pagination.total} complaint{pagination.total !== 1 ? 's' : ''}
        </span>
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /><p>Loading complaints...</p></div>
      ) : complaints.length === 0 ? (
        <div className="empty-state card">
          <FileText size={48} />
          <h3>No complaints found</h3>
          <p>Try adjusting your filters or submit a new complaint.</p>
        </div>
      ) : (
        <>
          <div className="grid-3">
            {complaints.map(c => <ComplaintCard key={c._id} complaint={c} />)}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 28 }}>
              {Array.from({ length: pagination.pages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`btn btn-sm ${p === pagination.page ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => fetchComplaints(p)}>
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
