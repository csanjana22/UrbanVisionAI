import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Clock, Building2, ChevronRight, Zap, ThumbsUp } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const STATUS_STYLES = {
  'Submitted': 'badge-submitted',
  'In Progress': 'badge-inprogress',
  'Resolved': 'badge-resolved',
  'Rejected': 'badge-rejected'
};

const PRIORITY_STYLES = {
  High: 'badge-high',
  Medium: 'badge-medium',
  Low: 'badge-low'
};

const ISSUE_ICONS = {
  pothole: '🕳️', garbage: '🗑️', electric: '⚡', tree: '🌳',
  water: '💧', road: '🛣️', building: '🏗️', other: '📋'
};

export default function ComplaintCard({ complaint }) {
  const navigate = useNavigate();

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
          <span className={`badge ${PRIORITY_STYLES[complaint.dynamicPriority || complaint.priority]}`}>
            <Zap size={10} /> {complaint.dynamicPriority || complaint.priority}
          </span>
          <span className={`badge ${STATUS_STYLES[complaint.status]}`}>{complaint.status}</span>
        </div>
        <div style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.6)', borderRadius: 8, padding: '4px 8px', fontSize: 18 }}>
          {ISSUE_ICONS[complaint.issueType] || '📋'}
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        {/* ID + type */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', fontFamily: 'monospace' }}>
            {complaint.complaintId}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {complaint.upvotes?.length > 0 && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>
                <ThumbsUp size={12} fill="var(--accent)" />
                {complaint.upvotes.length}
              </span>
            )}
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

        {/* Meta */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            <Building2 size={13} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{complaint.department}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            <MapPin size={13} />
            <span>{complaint.location?.latitude?.toFixed(4)}, {complaint.location?.longitude?.toFixed(4)}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            <Clock size={13} />
            <span>{formatDistanceToNow(new Date(complaint.createdAt), { addSuffix: true })}</span>
          </div>
        </div>
      </div>
    </div>
  );
}


