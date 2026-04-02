import React, { useState, useEffect } from 'react';
import { getAnalytics } from '../hooks/api';
import toast from 'react-hot-toast';
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { BarChart2, MapPin, TrendingUp, Activity } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const COLORS = ['#38bdf8', '#f59e0b', '#22c55e', '#ef4444', '#a78bfa', '#fb7185', '#34d399', '#fbbf24'];
const PRIORITY_COLORS = { High: '#ef4444', Medium: '#f59e0b', Low: '#22c55e' };
const STATUS_COLORS = { Submitted: '#38bdf8', 'In Progress': '#f59e0b', Resolved: '#22c55e', Rejected: '#ef4444' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>
      {label && <p style={{ color: 'var(--text-muted)', marginBottom: 4, fontWeight: 600 }}>{label}</p>}
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || 'var(--text-primary)' }}>{p.name}: <strong>{p.value}</strong></p>
      ))}
    </div>
  );
};

function SectionTitle({ icon: Icon, title }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, marginTop: 8 }}>
      <Icon size={18} color="var(--accent)" />
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 19 }}>{title}</h2>
    </div>
  );
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data } = await getAnalytics();
        if (data.success) setAnalytics(data.analytics);
      } catch { toast.error('Failed to load analytics'); }
      finally { setLoading(false); }
    };
    fetch();
  }, []);

  if (loading) return <div className="loading-center" style={{ minHeight: '80vh' }}><div className="spinner" /><p>Loading analytics...</p></div>;
  if (!analytics) return null;

  const { summary, byStatus, byPriority, byIssueType, byDepartment, trend, heatmapData } = analytics;

  // Ensure heatmap is unresolved only (defense in depth)
  const unresolvedHeatmapData = heatmapData.filter(d => ['Submitted', 'In Progress'].includes(d.status));

  // Group heatmap by priority for visual representation
  const heatGroups = {
    High: unresolvedHeatmapData.filter(d => d.priority === 'High'),
    Medium: unresolvedHeatmapData.filter(d => d.priority === 'Medium'),
    Low: unresolvedHeatmapData.filter(d => d.priority === 'Low'),
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BarChart2 size={26} color="var(--accent)" /> Analytics & Reports
        </h1>
        <p>City-wide civic issue insights, trends, and distribution reports.</p>
      </div>

      {/* Summary Boxes */}
      <div className="grid-4" style={{ marginBottom: 32 }}>
        {[
          { label: 'Total Complaints', value: summary.total, color: 'var(--accent)' },
          { label: 'Registered Users', value: summary.users, color: 'var(--accent2)' },
          { label: 'Resolved', value: summary.resolved, color: 'var(--success)' },
          { label: 'Resolution Rate', value: `${summary.resolutionRate}%`, color: 'var(--success)' },
        ].map(({ label, value, color }) => (
          <div key={label} className="card fade-in" style={{ textAlign: 'center', borderTop: `3px solid ${color}` }}>
            <p style={{ fontSize: 32, fontWeight: 800, fontFamily: 'var(--font-display)', color }}>{value}</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{label}</p>
          </div>
        ))}
      </div>

      {/* Trend over time */}
      <SectionTitle icon={TrendingUp} title="Complaint Trend (Last 30 Days)" />
      <div className="card" style={{ marginBottom: 32 }}>
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={trend} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="date" stroke="var(--text-muted)" tick={{ fontSize: 11 }} tickFormatter={v => v.slice(5)} />
            <YAxis stroke="var(--text-muted)" tick={{ fontSize: 12 }} allowDecimals={false} />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="count" stroke="var(--accent)" strokeWidth={2.5} dot={{ fill: 'var(--accent)', r: 3 }} name="Complaints" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Status + Priority */}
      <div className="grid-2" style={{ marginBottom: 32 }}>
        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16, fontSize: 16 }}>By Status</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={byStatus} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                {byStatus.map((entry, i) => (
                  <Cell key={i} fill={STATUS_COLORS[entry.name] || COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16, fontSize: 16 }}>By Priority</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={byPriority} cx="50%" cy="50%" outerRadius={80} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                {byPriority.map((entry, i) => (
                  <Cell key={i} fill={PRIORITY_COLORS[entry.name] || COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Issue type distribution */}
      <SectionTitle icon={Activity} title="Issue Type Distribution" />
      <div className="card" style={{ marginBottom: 32 }}>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={byIssueType} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="name" stroke="var(--text-muted)" tick={{ fontSize: 12 }} />
            <YAxis stroke="var(--text-muted)" tick={{ fontSize: 12 }} allowDecimals={false} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" name="Complaints" radius={[4, 4, 0, 0]}>
              {byIssueType.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Department distribution */}
      <SectionTitle icon={BarChart2} title="Department Workload" />
      <div className="card" style={{ marginBottom: 32 }}>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={byDepartment} layout="vertical" margin={{ top: 5, right: 20, bottom: 5, left: 160 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" stroke="var(--text-muted)" tick={{ fontSize: 12 }} allowDecimals={false} />
            <YAxis type="category" dataKey="name" stroke="var(--text-muted)" tick={{ fontSize: 11 }} width={160} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="value" name="Complaints" fill="var(--accent)" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Heatmap simulation */}
      <SectionTitle icon={MapPin} title="Area-wise Issue Heatmap (Unresolved Only)" />
      <div className="card" style={{ marginBottom: 32 }}>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
          Geographic map of unresolved complaint locations by priority. Each dot is a live issue location.
        </p>

        <div style={{ height: 430, borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
          <MapContainer
            center={unresolvedHeatmapData.length > 0 ? [unresolvedHeatmapData[0].lat, unresolvedHeatmapData[0].lng] : [17.3850, 78.4867]}
            zoom={unresolvedHeatmapData.length > 0 ? 12 : 4}
            style={{ width: '100%', height: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />

            {unresolvedHeatmapData.map((point, i) => {
              const color = PRIORITY_COLORS[point.priority] || '#38bdf8';
              const radius = point.priority === 'High' ? 14 : point.priority === 'Medium' ? 10 : 7;

              return (
                <CircleMarker
                  key={i}
                  center={[point.lat, point.lng]}
                  pathOptions={{ color, fillColor: color, fillOpacity: 0.7 }}
                  radius={radius}
                >
                  <Popup>
                    <div style={{ minWidth: 150, fontSize: 13 }}>
                      <strong>{point.type || 'Other'}</strong><br />
                      Priority: {point.priority}<br />
                      Status: {point.status}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
          </MapContainer>
        </div>

        <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 16, fontSize: 12 }}>
          {Object.entries(PRIORITY_COLORS).map(([p, c]) => (
            <div key={p} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />
              <span style={{ color: 'var(--text-secondary)' }}>{p}</span>
            </div>
          ))}
        </div>

        {unresolvedHeatmapData.length === 0 ? (
          <div style={{ marginTop: 12, color: 'var(--text-muted)' }}>
            No unresolved issue data available for map plotting.
          </div>
        ) : (
          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>
            Showing {unresolvedHeatmapData.length} unresolved complaint locations. Larger dots = higher priority.
          </p>
        )}
      </div>
    </div>
  );
}
