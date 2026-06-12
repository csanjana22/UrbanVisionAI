import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getComplaint, upvoteComplaint, removeUpvote, verifyComplaint } from '../hooks/api';
import { useAuth } from '../context/AuthContext';
import StatusTimeline from '../components/StatusTimeline';
import toast from 'react-hot-toast';
import { ArrowLeft, MapPin, Building2, Zap, Brain, Clock, Hash, ThumbsUp, Check, X } from 'lucide-react';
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
  const { user } = useAuth();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [verifStatus, setVerifStatus] = useState('Resolved');
  const [verifComment, setVerifComment] = useState('');
  const [submittingVerif, setSubmittingVerif] = useState(false);

  const hasVoted = complaint?.upvotes?.some(v => (v._id === user?._id || v === user?._id));
  const voteCount = complaint?.upvotes?.length || 0;

  const handleUpvote = async () => {
    try {
      if (hasVoted) {
        const { data } = await removeUpvote(complaint._id);
        if (data.success) {
          setComplaint(data.complaint);
          toast.success('Upvote removed');
        }
      } else {
        const { data } = await upvoteComplaint(complaint._id);
        if (data.success) {
          setComplaint(data.complaint);
          toast.success('Complaint upvoted!');
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update vote');
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    try {
      setSubmittingVerif(true);
      const { data } = await verifyComplaint(complaint._id, {
        status: verifStatus,
        comment: verifComment
      });
      if (data.success) {
        setComplaint(data.complaint);
        setVerifComment('');
        toast.success('Verification submitted!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit verification');
    } finally {
      setSubmittingVerif(false);
    }
  };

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
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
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
                
                {user && (
                  <button
                    onClick={handleUpvote}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      background: hasVoted ? 'var(--accent)' : 'var(--bg-secondary)',
                      color: hasVoted ? '#fff' : 'var(--text-secondary)',
                      border: '1px solid rgba(56, 189, 248, 0.2)', borderRadius: 'var(--radius-md)', padding: '6px 12px',
                      fontSize: 13, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s'
                    }}
                  >
                    <ThumbsUp size={13} fill={hasVoted ? '#fff' : 'none'} />
                    {hasVoted ? 'Upvoted' : 'Upvote'} ({voteCount})
                  </button>
                )}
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

          {/* Community Verification */}
          <div className="card">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Check size={18} color="var(--success)" /> Community Verification
            </h3>
            
            {/* List of verifications */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
              {complaint.verifications && complaint.verifications.length > 0 ? (
                complaint.verifications.map((v, idx) => (
                  <div key={idx} style={{
                    padding: '12px 16px', background: 'var(--bg-secondary)',
                    border: '1px solid var(--border)', borderRadius: 'var(--radius-md)',
                    display: 'flex', flexDirection: 'column', gap: 6
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 13, fontWeight: 600 }}>{v.user?.name || 'Anonymous User'}</span>
                      <span style={{
                        fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 12,
                        background: v.status === 'Resolved' ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)',
                        color: v.status === 'Resolved' ? 'var(--success)' : 'var(--danger)'
                      }}>
                        {v.status === 'Resolved' ? '✓ Resolved' : '✗ Still Broken'}
                      </span>
                    </div>
                    {v.comment && <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{v.comment}</p>}
                    <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {format(new Date(v.timestamp), 'MMM d, yyyy · h:mm a')}
                    </span>
                  </div>
                ))
              ) : (
                <p style={{ fontSize: 14, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                  No community verifications yet.
                </p>
              )}
            </div>

            {/* Verification Form (only shown if complaint is Resolved or In Progress) */}
            {user && (complaint.status === 'Resolved' || complaint.status === 'In Progress') && (
              <form onSubmit={handleVerify} style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
                <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12 }}>Verify this issue's current status:</h4>
                <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <button
                    type="button"
                    onClick={() => setVerifStatus('Resolved')}
                    style={{
                      flex: 1, padding: '8px 12px', borderRadius: 'var(--radius-md)',
                      background: verifStatus === 'Resolved' ? 'rgba(34,197,94,0.2)' : 'var(--bg-secondary)',
                      border: verifStatus === 'Resolved' ? '1px solid var(--success)' : '1px solid var(--border)',
                      color: verifStatus === 'Resolved' ? 'var(--success)' : 'var(--text-secondary)',
                      fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    <Check size={14} /> Resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerifStatus('Still Broken')}
                    style={{
                      flex: 1, padding: '8px 12px', borderRadius: 'var(--radius-md)',
                      background: verifStatus === 'Still Broken' ? 'rgba(239,68,68,0.2)' : 'var(--bg-secondary)',
                      border: verifStatus === 'Still Broken' ? '1px solid var(--danger)' : '1px solid var(--border)',
                      color: verifStatus === 'Still Broken' ? 'var(--danger)' : 'var(--text-secondary)',
                      fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    <X size={14} /> Still Broken
                  </button>
                </div>
                
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    placeholder="Add a comment (optional)..."
                    value={verifComment}
                    onChange={(e) => setVerifComment(e.target.value)}
                    style={{
                      flex: 1, padding: '8px 12px', borderRadius: 'var(--radius-md)',
                      background: 'var(--bg-secondary)', border: '1px solid var(--border)',
                      color: 'var(--text-primary)', fontSize: 13
                    }}
                  />
                  <button
                    type="submit"
                    disabled={submittingVerif}
                    className="btn btn-primary btn-sm"
                    style={{ padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    Submit
                  </button>
                </div>
              </form>
            )}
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
