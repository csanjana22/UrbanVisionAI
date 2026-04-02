import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getGlobalFeed, upvoteComplaint, removeUpvote } from '../hooks/api';
import ComplaintCard from '../components/ComplaintCard';
import { FileText, ThumbsUp, TrendingUp, Filter, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const FeedComplaintCard = ({ complaint, onUpvote, userId }) => {
  const navigate = useNavigate();
  const hasVoted = complaint.upvotes?.some(id => id._id === userId || id === userId);
  const voteCount = complaint.upvotes?.length || 0;

  const handleUpvote = async (e) => {
    e.stopPropagation();
    try {
      if (hasVoted) {
        await removeUpvote(complaint._id);
        toast.success('Upvote removed');
      } else {
        await upvoteComplaint(complaint._id);
        toast.success('Complaint upvoted!');
      }
      onUpvote(); // Refresh the feed
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update vote');
    }
  };

  return (
    <div
      className="card fade-in"
      onClick={() => navigate(`/complaints/${complaint._id}`)}
      style={{ cursor: 'pointer', padding: 0, overflow: 'hidden' }}
    >
      {/* Image */}
      <div style={{ position: 'relative', height: 160, overflow: 'hidden', background: 'var(--bg-secondary)' }}>
        <img
          src={`http://localhost:5000${complaint.imageUrl}`}
          alt={complaint.issueType}
          style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.3s' }}
          onMouseEnter={e => e.target.style.transform = 'scale(1.05)'}
          onMouseLeave={e => e.target.style.transform = 'scale(1)'}
          onError={e => { e.target.src = 'https://via.placeholder.com/400x160/111c2e/38bdf8?text=No+Image'; }}
        />
        <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6 }}>
          <span className={`badge ${complaint.dynamicPriority === 'High' ? 'badge-high' : complaint.dynamicPriority === 'Medium' ? 'badge-medium' : 'badge-low'}`}>
            <TrendingUp size={10} /> {complaint.dynamicPriority}
          </span>
          <span className={`badge ${complaint.status === 'Submitted' ? 'badge-submitted' : complaint.status === 'In Progress' ? 'badge-inprogress' : complaint.status === 'Resolved' ? 'badge-resolved' : 'badge-rejected'}`}>
            {complaint.status}
          </span>
        </div>
        <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.6)', borderRadius: 8, padding: '4px 8px', fontSize: 18 }}>
          {complaint.issueType === 'pothole' ? '🕳️' : complaint.issueType === 'garbage' ? '🗑️' : complaint.issueType === 'electric' ? '⚡' : complaint.issueType === 'tree' ? '🌳' : complaint.issueType === 'water' ? '💧' : complaint.issueType === 'road' ? '🛣️' : complaint.issueType === 'building' ? '🏗️' : '📋'}
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        {/* ID + type + votes */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>
            {complaint.complaintId}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={handleUpvote}
              style={{
                display: 'flex', alignItems: 'center', gap: 4,
                background: hasVoted ? 'var(--accent)' : 'var(--bg-secondary)',
                color: hasVoted ? '#fff' : 'var(--text-secondary)',
                border: 'none', borderRadius: 'var(--radius-sm)', padding: '4px 8px',
                fontSize: 12, cursor: 'pointer', transition: 'all 0.2s'
              }}
            >
              <ThumbsUp size={12} fill={hasVoted ? '#fff' : 'none'} />
              {voteCount}
            </button>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', textTransform: 'capitalize' }}>
              {complaint.issueType}
            </span>
          </div>
        </div>

        {/* Description */}
        <p style={{
          fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden'
        }}>
          {complaint.description}
        </p>

        {/* User info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <div style={{
            width: 24, height: 24, borderRadius: '50%',
            background: 'linear-gradient(135deg, var(--accent-dim), #0284c7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 700, color: '#fff'
          }}>
            {complaint.user?.name?.charAt(0).toUpperCase()}
          </div>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            by {complaint.user?.name}
          </span>
        </div>

        {/* Meta */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            <FileText size={13} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{complaint.department}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            <span>{complaint.location?.latitude?.toFixed(4)}, {complaint.location?.longitude?.toFixed(4)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            <span>{new Date(complaint.createdAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function GlobalFeedPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const fetchFeed = async (page = 1) => {
    try {
      setLoading(true);
      const { data } = await getGlobalFeed({ page, limit: 12, sortBy, sortOrder });
      setComplaints(data.complaints);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load community feed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, [sortBy, sortOrder]);

  const handleSort = (newSortBy) => {
    if (sortBy === newSortBy) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(newSortBy);
      setSortOrder('desc');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Community Feed 🌍</h1>
        <p>Discover and support civic issues reported by the community. Upvote to increase priority!</p>
      </div>

      {/* Controls */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 24, flexWrap: 'wrap', gap: 12
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            className={`btn ${sortBy === 'createdAt' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => handleSort('createdAt')}
          >
            Latest {sortBy === 'createdAt' && (sortOrder === 'desc' ? '↓' : '↑')}
          </button>
          <button
            className={`btn ${sortBy === 'upvotes' ? 'btn-primary' : 'btn-secondary'} btn-sm`}
            onClick={() => handleSort('upvotes')}
          >
            Most Upvoted {sortBy === 'upvotes' && (sortOrder === 'desc' ? '↓' : '↑')}
          </button>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => fetchFeed()}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="loading-center"><div className="spinner" /><p>Loading community feed...</p></div>
      ) : complaints.length === 0 ? (
        <div className="empty-state card">
          <FileText size={48} />
          <h3>No complaints yet</h3>
          <p>Be the first to report a civic issue!</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/submit')}>
            <FileText size={16} /> Report Issue
          </button>
        </div>
      ) : (
        <>
          <div className="grid-3">
            {complaints.map(c => (
              <FeedComplaintCard
                key={c._id}
                complaint={c}
                onUpvote={() => fetchFeed(pagination.page)}
                userId={user._id}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div style={{
              display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8,
              marginTop: 32, padding: '16px 0'
            }}>
              <button
                className="btn btn-secondary btn-sm"
                disabled={pagination.page <= 1}
                onClick={() => fetchFeed(pagination.page - 1)}
              >
                Previous
              </button>
              <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={pagination.page >= pagination.pages}
                onClick={() => fetchFeed(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}