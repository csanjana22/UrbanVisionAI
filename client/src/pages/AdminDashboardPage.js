import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAdminDashboard } from '../hooks/api';
import StatCard from '../components/StatCard';
import toast from 'react-hot-toast';
import { FileText, Clock, CheckCircle, XCircle, AlertTriangle, Users, Shield, ArrowRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const PRIORITY_COLOR = { High: 'var(--danger)', Medium: 'var(--warning)', Low: 'var(--success)' };
const STATUS_COLOR = { 'Submitted': 'var(--accent)', 'In Progress': 'var(--warning)', 'Resolved': 'var(--success)', 'Rejected': 'var(--danger)' };

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await getAdminDashboard();
        if (data.success) setDashboard(data.dashboard);
      } catch { toast.error('Failed to load dashboard'); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  if (loading) return <div className="loading-center" style={{ minHeight: '80vh' }}><div className="spinner" /><p>Loading...</p></div>;

  const s = dashboard?.stats || {};

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Shield size={26} color="var(--accent2)" /> Admin Dashboard
        </h1>
        <p>Manage and monitor all civic complaints across the city.</p>
      </div>

      {/* Summary stats */}
      <div className="grid-4" style={{ marginBottom: 28 }}>
        <StatCard title="Total Complaints" value={s.total} icon={FileText} color="var(--accent)" />
        <StatCard title="Pending" value={s.pending} icon={AlertTriangle} color="var(--danger)" subtitle="Needs attention" />
        <StatCard title="In Progress" value={s.inProgress} icon={Clock} color="var(--warning)" />
        <StatCard title="Resolved" value={s.resolved} icon={CheckCircle} color="var(--success)" />
      </div>

      <div className="grid-3" style={{ marginBottom: 28 }}>
        <StatCard title="High Priority" value={s.high} icon={AlertTriangle} color="var(--danger)" />
        <StatCard title="Medium Priority" value={s.medium} icon={Clock} color="var(--warning)" />
        <StatCard title="Low Priority" value={s.low} icon={CheckCircle} color="var(--success)" />
      </div>

      {/* Quick actions */}
      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(56,189,248,0.08), rgba(14,165,233,0.03))', border: '1px solid rgba(56,189,248,0.15)', cursor: 'pointer' }} onClick={() => navigate('/admin/complaints')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 6 }}>Manage Complaints</h3>
              <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Review, update status and assign departments</p>
            </div>
            <ArrowRight size={20} color="var(--accent)" />
          </div>
        </div>
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(245,158,11,0.08), rgba(245,158,11,0.03))', border: '1px solid rgba(245,158,11,0.15)', cursor: 'pointer' }} onClick={() => navigate('/analytics')}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 6 }}>View Analytics</h3>
              <p style={{ fontSize: 14, color: 'var(--text-muted)' }}>Charts, heatmaps and distribution reports</p>
            </div>
            <ArrowRight size={20} color="var(--accent2)" />
          </div>
        </div>
      </div>

      {/* Recent complaints table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '18px 24px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 17 }}>Recent Complaints</h3>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin/complaints')}>
            View All <ArrowRight size={14} />
          </button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>User</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {dashboard?.recentComplaints?.map(c => (
                <tr key={c._id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/complaints/${c._id}`)}>
                  <td style={{ fontFamily: 'monospace', color: 'var(--accent)', fontWeight: 600 }}>{c.complaintId}</td>
                  <td style={{ textTransform: 'capitalize' }}>{c.issueType}</td>
                  <td>{c.user?.name || '—'}</td>
                  <td>
                    <span style={{ color: PRIORITY_COLOR[c.priority], fontWeight: 600, fontSize: 13 }}>
                      ● {c.priority}
                    </span>
                  </td>
                  <td>
                    <span style={{ color: STATUS_COLOR[c.status], fontWeight: 600, fontSize: 13 }}>
                      {c.status}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
