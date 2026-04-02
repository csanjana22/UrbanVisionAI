import React, { useState, useEffect } from 'react';
import { getNotifications, markAllRead, markRead, deleteNotification } from '../hooks/api';
import toast from 'react-hot-toast';
import { Bell, CheckCheck, Trash2, Check } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const TYPE_COLORS = {
  success: 'var(--success)', info: 'var(--accent)',
  warning: 'var(--warning)', error: 'var(--danger)'
};
const TYPE_BG = {
  success: 'var(--success-dim)', info: 'var(--accent-glow)',
  warning: 'var(--warning-dim)', error: 'var(--danger-dim)'
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const { data } = await getNotifications();
      if (data.success) { setNotifications(data.notifications); setUnread(data.unreadCount); }
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const handleMarkAllRead = async () => {
    try {
      await markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      setUnread(0);
      toast.success('All marked as read');
    } catch { toast.error('Failed to update'); }
  };

  const handleMarkRead = async (id) => {
    try {
      await markRead(id);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, read: true } : n));
      setUnread(prev => Math.max(0, prev - 1));
    } catch {}
  };

  const handleDelete = async (id) => {
    try {
      await deleteNotification(id);
      const notif = notifications.find(n => n._id === id);
      setNotifications(prev => prev.filter(n => n._id !== id));
      if (notif && !notif.read) setUnread(prev => Math.max(0, prev - 1));
      toast.success('Notification deleted');
    } catch { toast.error('Failed to delete'); }
  };

  return (
    <div className="page-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div className="page-header" style={{ marginBottom: 0 }}>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={26} /> Notifications
            {unread > 0 && (
              <span style={{ background: 'var(--danger)', color: '#fff', borderRadius: 12, fontSize: 13, fontWeight: 700, padding: '2px 10px' }}>
                {unread}
              </span>
            )}
          </h1>
          <p>Stay updated on your complaint activity.</p>
        </div>
        {unread > 0 && (
          <button className="btn btn-secondary btn-sm" onClick={handleMarkAllRead}>
            <CheckCheck size={15} /> Mark All Read
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading-center"><div className="spinner" /><p>Loading...</p></div>
      ) : notifications.length === 0 ? (
        <div className="empty-state card">
          <Bell size={48} />
          <h3>No notifications yet</h3>
          <p>You'll see updates about your complaints here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {notifications.map(notif => (
            <div
              key={notif._id}
              className="card fade-in"
              style={{
                padding: '16px 20px',
                borderLeft: `3px solid ${TYPE_COLORS[notif.type] || 'var(--accent)'}`,
                background: !notif.read ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                opacity: notif.read ? 0.75 : 1,
                transition: 'opacity 0.2s'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <div style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: notif.read ? 'transparent' : TYPE_COLORS[notif.type],
                      flexShrink: 0
                    }} />
                    <h4 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{notif.title}</h4>
                    {notif.complaintId && (
                      <span style={{ fontSize: 11, color: 'var(--accent)', fontFamily: 'monospace', background: 'var(--accent-glow)', padding: '1px 6px', borderRadius: 4 }}>
                        {notif.complaintId}
                      </span>
                    )}
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, marginLeft: 16 }}>
                    {notif.message}
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6, marginLeft: 16 }}>
                    {formatDistanceToNow(new Date(notif.createdAt), { addSuffix: true })}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                  {!notif.read && (
                    <button className="btn btn-sm btn-secondary" style={{ padding: '4px 8px' }} onClick={() => handleMarkRead(notif._id)} title="Mark as read">
                      <Check size={14} />
                    </button>
                  )}
                  <button className="btn btn-sm" style={{ padding: '4px 8px', background: 'var(--danger-dim)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.2)' }} onClick={() => handleDelete(notif._id)} title="Delete">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
