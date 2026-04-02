import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMyComplaints, getMyStats } from '../hooks/api';
import StatCard from '../components/StatCard';
import ComplaintCard from '../components/ComplaintCard';
import { PlusCircle, FileText, CheckCircle, Clock, AlertTriangle, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cRes, sRes] = await Promise.all([
          getMyComplaints({ limit: 6 }),
          getMyStats()
        ]);
        setComplaints(cRes.data.complaints);
        setStats(sRes.data.stats);
      } catch (err) {
        toast.error('Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getStatValue = (name) => stats?.byStatus?.find(s => s.name === name)?.value || 0;

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p>Here's an overview of your civic reports and their status.</p>
      </div>

      {/* Quick action */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(56,189,248,0.12) 0%, rgba(14,165,233,0.05) 100%)',
        border: '1px solid rgba(56,189,248,0.2)', borderRadius: 'var(--radius-lg)',
        padding: '20px 24px', marginBottom: 28, display: 'flex',
        alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12
      }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 18, marginBottom: 4 }}>
            Spot a civic issue?
          </h3>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            Report it now and our AI will classify and route it automatically.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/submit')}>
          <PlusCircle size={16} /> Report Issue
        </button>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /><p>Loading...</p></div>
      ) : (
        <>
          <div className="grid-4" style={{ marginBottom: 32 }}>
            <StatCard title="Total Complaints" value={stats?.total} icon={FileText} color="var(--accent)" />
            <StatCard title="In Progress" value={getStatValue('In Progress')} icon={Clock} color="var(--warning)" />
            <StatCard title="Resolved" value={getStatValue('Resolved')} icon={CheckCircle} color="var(--success)" />
            <StatCard title="Pending" value={getStatValue('Submitted')} icon={AlertTriangle} color="var(--danger)" />
          </div>

          {/* Recent complaints */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 20 }}>Recent Reports</h2>
            <button className="btn btn-secondary btn-sm" onClick={() => navigate('/complaints')}>
              View All <TrendingUp size={14} />
            </button>
          </div>

          {complaints.length === 0 ? (
            <div className="empty-state card">
              <FileText size={48} />
              <h3>No complaints yet</h3>
              <p>Start by reporting your first civic issue.</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/submit')}>
                <PlusCircle size={16} /> Report Issue
              </button>
            </div>
          ) : (
            <div className="grid-3">
              {complaints.map(c => <ComplaintCard key={c._id} complaint={c} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
