import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getComplaint } from '../hooks/api';
import StatusTimeline from '../components/StatusTimeline';
import toast from 'react-hot-toast';
import { ArrowLeft, MapPin, Building2, Zap, Brain, Clock, Hash } from 'lucide-react';
import { format } from 'date-fns';

const PRIORITY_COLORS = { High: 'var(--danger)', Medium: 'var(--warning)', Low: 'var(--success)' };
const STATUS_COLORS = {
  'Submitted': 'var(--accent)', 'In Progress': 'var(--warning)',
  'Resolved': 'var(--success)', 'Rejected': 'var(--danger)'
};

const InfoRow = ({ icon: Icon, label, value }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
    <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={15} color="var(--accent)" />
    </div>
    <div>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 }}>{label}</p>
      <p style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{value || '—'}</p>
    </div>
  </div>
);

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await getComplaint(id);
        if (data.success) setComplaint(data.complaint);
      } catch {
        toast.error('Failed to load complaint');
        navigate('/complaints');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  if (loading) return <div className="loading-center" style={{ minHeight: '80vh' }}><div className="spinner" /><p>Loading...</p></div>;
  if (!complaint) return null;

  return (
    <div className="page-container">
      <button className="btn btn-secondary btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 24 }}>
        <ArrowLeft size={15} /> Back
      </button>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24, alignItems: 'start' }}>
        {/* Left */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Header card */}
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <img
              src={`http://localhost:5000${complaint.imageUrl}`}
              alt={complaint.issueType}
              style={{ width: '100%', height: 300, objectFit: 'cover' }}
              onError={e => e.target.src = 'https://via.placeholder.com/800x300/111c2e/38bdf8?text=No+Image'}
            />
            <div style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'monospace', fontSize: 13, fontWeight: 700, color: 'var(--accent)', background: 'var(--accent-glow)', padding: '4px 10px', borderRadius: 6 }}>
                  #{complaint.complaintId}
                </span>
                <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: `${STATUS_COLORS[complaint.status]}20`, color: STATUS_COLORS[complaint.status] }}>
                  ● {complaint.status}
                </span>
                <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700, background: `${PRIORITY_COLORS[complaint.priority]}18`, color: PRIORITY_COLORS[complaint.priority] }}>
                  {complaint.priority} Priority
                </span>
              </div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, marginBottom: 10, textTransform: 'capitalize' }}>
                {complaint.issueType} Issue
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 15, lineHeight: 1.7 }}>{complaint.description}</p>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 20 }}>Status Timeline</h3>
            <StatusTimeline statusHistory={complaint.statusHistory} currentStatus={complaint.status} />
          </div>
        </div>

        {/* Right */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 4, fontSize: 17 }}>Complaint Details</h3>
            <InfoRow icon={Hash} label="Complaint ID" value={complaint.complaintId} />
            <InfoRow icon={Building2} label="Department" value={complaint.department} />
            <InfoRow icon={MapPin} label="Location" value={`${complaint.location?.latitude?.toFixed(5)}, ${complaint.location?.longitude?.toFixed(5)}`} />
            {complaint.location?.address && (
              <InfoRow icon={MapPin} label="Address" value={complaint.location.address} />
            )}
            <InfoRow icon={Clock} label="Submitted" value={format(new Date(complaint.createdAt), 'MMM d, yyyy · h:mm a')} />
            <InfoRow icon={Clock} label="Last Updated" value={format(new Date(complaint.updatedAt), 'MMM d, yyyy · h:mm a')} />
          </div>

          {/* AI Info */}
          <div className="card" style={{ background: 'linear-gradient(135deg, rgba(56,189,248,0.06), rgba(14,165,233,0.02))', border: '1px solid rgba(56,189,248,0.12)' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8, fontSize: 17 }}>
              <Brain size={16} color="var(--accent)" /> AI Classification
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>Detected Type</span>
                <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{complaint.issueType}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ color: 'var(--text-muted)' }}>Confidence</span>
                <span style={{ fontWeight: 600, color: 'var(--success)' }}>{Math.round((complaint.confidence || 0) * 100)}%</span>
              </div>
              {complaint.confidence > 0 && (
                <div style={{ height: 4, background: 'var(--border)', borderRadius: 4, overflow: 'hidden', marginTop: 4 }}>
                  <div style={{
                    height: '100%', width: `${Math.round(complaint.confidence * 100)}%`,
                    background: 'linear-gradient(90deg, var(--accent), var(--success))', borderRadius: 4
                  }} />
                </div>
              )}
            </div>
          </div>

          {/* Assigned to */}
          {complaint.assignedTo && (
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 10, fontSize: 17 }}>Assigned To</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{complaint.assignedTo}</p>
            </div>
          )}
        </div>
      </div>

      <style>{`@media (max-width: 900px) { .page-container > div:last-child { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
