import React from 'react';
import { CheckCircle, Clock, XCircle, AlertCircle, Circle } from 'lucide-react';
import { format } from 'date-fns';

const STATUS_ORDER = ['Submitted', 'In Progress', 'Resolved'];

const ICONS = {
  Submitted: AlertCircle,
  'In Progress': Clock,
  Resolved: CheckCircle,
  Rejected: XCircle
};

const COLORS = {
  Submitted: 'var(--accent)',
  'In Progress': 'var(--warning)',
  Resolved: 'var(--success)',
  Rejected: 'var(--danger)'
};

export default function StatusTimeline({ statusHistory, currentStatus }) {
  const isRejected = currentStatus === 'Rejected';

  return (
    <div style={{ padding: '8px 0' }}>
      {statusHistory && statusHistory.length > 0 ? (
        <div style={{ position: 'relative' }}>
          {statusHistory.map((entry, index) => {
            const Icon = ICONS[entry.status] || Circle;
            const color = COLORS[entry.status] || 'var(--text-muted)';
            const isLast = index === statusHistory.length - 1;

            return (
              <div key={index} style={{ display: 'flex', gap: 16, marginBottom: isLast ? 0 : 24, position: 'relative' }}>
                {/* Line */}
                {!isLast && (
                  <div style={{
                    position: 'absolute', left: 15, top: 32, width: 2,
                    height: 'calc(100% + 8px)', background: 'var(--border)'
                  }} />
                )}

                {/* Icon */}
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: `${color}20`, border: `2px solid ${color}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1
                }}>
                  <Icon size={15} color={color} />
                </div>

                {/* Content */}
                <div style={{ flex: 1, paddingTop: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{entry.status}</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {format(new Date(entry.timestamp), 'MMM d, yyyy · h:mm a')}
                    </span>
                  </div>
                  {entry.comment && (
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{entry.comment}</p>
                  )}
                  {entry.updatedBy && (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                      by {entry.updatedBy?.name || 'System'}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No status history available.</p>
      )}
    </div>
  );
}
