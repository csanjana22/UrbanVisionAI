import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { submitComplaint, predictIssue } from '../hooks/api';
import toast from 'react-hot-toast';
import {
  Upload, MapPin, Cpu, CheckCircle, AlertTriangle,
  X, Image, Loader, Send, Navigation
} from 'lucide-react';

const ISSUE_TYPES = [
  { value: 'pothole', label: '🕳️ Pothole', priority: 'High' },
  { value: 'garbage', label: '🗑️ Garbage', priority: 'Medium' },
  { value: 'electric', label: '⚡ Electric Damage', priority: 'High' },
  { value: 'tree', label: '🌳 Tree Issue', priority: 'Low' },
  { value: 'water', label: '💧 Water/Drainage', priority: 'Medium' },
  { value: 'road', label: '🛣️ Road Damage', priority: 'High' },
  { value: 'building', label: '🏗️ Building/Structure', priority: 'Low' },
  { value: 'other', label: '📋 Other', priority: 'Low' },
];

export default function SubmitComplaintPage() {
  const navigate = useNavigate();
  const fileRef = useRef();

  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [description, setDescription] = useState('');
  const [issueType, setIssueType] = useState('');
  const [location, setLocation] = useState({ latitude: '', longitude: '', address: '' });
  const [prediction, setPrediction] = useState(null);
  const [lowConfidenceWarning, setLowConfidenceWarning] = useState('');
  const [loading, setLoading] = useState(false);
  const [predicting, setPredicting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const handleImageChange = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload an image file'); return; }
    if (file.size > 10 * 1024 * 1024) { toast.error('Image must be under 10MB'); return; }
    setImage(file);
    setImagePreview(URL.createObjectURL(file));
    setPrediction(null);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleImageChange(file);
  }, []);

  const handlePredict = async () => {
    if (!image) { toast.error('Upload an image first for AI classification'); return; }
    setPredicting(true);
    try {
      const fd = new FormData();
      fd.append('image', image);
      const { data } = await predictIssue(fd);
      if (data.success) {
        setPrediction(data.prediction);
        setIssueType(data.prediction.issueType);

        if (data.prediction.lowConfidence) {
          setLowConfidenceWarning(data.prediction.warning || 'Low confidence detected; please upload a clearer image.');
          toast.error(data.prediction.warning || 'Low confidence detected; please upload a clearer image.');
        } else {
          setLowConfidenceWarning('');
          toast.success(`AI classified as: ${data.prediction.label} (${Math.round(data.prediction.confidence * 100)}%)`);
        }
      }
    } catch (err) {
      toast.error('Prediction failed');
    } finally {
      setPredicting(false);
    }
  };

  const getLocation = () => {
    if (!navigator.geolocation) { toast.error('Geolocation not supported'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation(prev => ({
          ...prev,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6)
        }));
        setLocating(false);
        toast.success('Location captured!');
      },
      () => {
        setLocating(false);
        toast.error('Could not get location. Please enter manually.');
      }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) { toast.error('Please upload an image'); return; }
    if (!issueType) { toast.error('Please run AI Analysis first to classify the issue'); return; }
    if (!location.latitude || !location.longitude) { toast.error('Please provide location'); return; }
    if (!description.trim()) { toast.error('Please add a description'); return; }

    if (prediction?.issueType === 'other' && prediction?.confidence <= 0.3) {
      toast.error('Cannot submit: image is not clear enough (AI confidence <= 30%). Please upload a clearer photo and retry.');
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('image', image);
      fd.append('description', description);
      fd.append('latitude', location.latitude);
      fd.append('longitude', location.longitude);
      fd.append('address', location.address);
      if (issueType) fd.append('issueType', issueType);
      if (prediction) fd.append('confidence', prediction.confidence);

      const { data } = await submitComplaint(fd);

      if (data.success) {
        if (data.isDuplicate) {
          toast.success('A similar complaint already exists. We have automatically upvoted it on your behalf!', { duration: 6000 });
          navigate(`/complaints/${data.existingComplaint._id}`);
        } else {
          toast.success('Complaint submitted successfully!');
          navigate(`/complaints/${data.complaint._id}`);
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setLoading(false);
    }
  };

  const priorityColor = {
    High: 'var(--danger)', Medium: 'var(--warning)', Low: 'var(--success)'
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>Report a Civic Issue</h1>
        <p>Upload an image and our AI will automatically classify and route your complaint.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: 24, alignItems: 'start' }}>
          {/* Left column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Image Upload */}
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Image size={18} color="var(--accent)" /> Upload Image
              </h3>

              {!imagePreview ? (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  onClick={() => fileRef.current?.click()}
                  style={{
                    border: `2px dashed ${dragOver ? 'var(--accent)' : 'var(--border-light)'}`,
                    borderRadius: 'var(--radius)',
                    padding: '40px 20px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: dragOver ? 'var(--accent-glow)' : 'var(--bg-secondary)',
                    transition: 'all 0.2s'
                  }}
                >
                  <Upload size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
                  <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                    Drag & drop or click to upload
                  </p>
                  <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>PNG, JPG, WEBP up to 10MB</p>
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                    onChange={(e) => handleImageChange(e.target.files[0])} />
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <img src={imagePreview} alt="Preview" style={{
                    width: '100%', height: 260, objectFit: 'cover',
                    borderRadius: 'var(--radius)', display: 'block'
                  }} />
                  <button type="button" onClick={() => { setImage(null); setImagePreview(null); setPrediction(null); }}
                    style={{
                      position: 'absolute', top: 10, right: 10, background: 'rgba(0,0,0,0.7)',
                      border: 'none', borderRadius: '50%', width: 32, height: 32,
                      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer'
                    }}>
                    <X size={16} />
                  </button>
                  <button type="button" onClick={() => fileRef.current?.click()}
                    className="btn btn-secondary btn-sm" style={{ marginTop: 10 }}>
                    Change Image
                  </button>
                  <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }}
                    onChange={(e) => handleImageChange(e.target.files[0])} />
                </div>
              )}
            </div>

            {/* Description */}
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16 }}>Description</h3>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Describe the issue</label>
                <textarea
                  className="form-input" placeholder="e.g., Large pothole near the bus stop causing accidents..."
                  value={description} onChange={(e) => setDescription(e.target.value)}
                  required style={{ minHeight: 120 }}
                />
              </div>
            </div>

          </div>

          {/* Right column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* AI Predict */}
            <div className="card" style={{ background: 'linear-gradient(135deg, rgba(56,189,248,0.06), rgba(14,165,233,0.02))', border: '1px solid rgba(56,189,248,0.15)' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={18} color="var(--accent)" /> AI Classification
              </h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14 }}>
                Upload a photo and our CNN model will classify the urban issue from the image.
              </p>
              <button type="button" className="btn btn-secondary" onClick={handlePredict} disabled={predicting} style={{ width: '100%', justifyContent: 'center' }}>
                {predicting ? <><Loader size={16} className="spin" style={{ animation: 'spin 0.8s linear infinite' }} /> Analyzing...</> : <><Cpu size={16} /> Run AI Analysis</>}
              </button>

              {prediction && (
                <div style={{ marginTop: 16, padding: 14, background: 'var(--bg-secondary)', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <CheckCircle size={16} color="var(--success)" />
                    <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--success)' }}>Analysis Complete</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Issue Type</span>
                      <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{prediction.issueType}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Confidence</span>
                      <span style={{ fontWeight: 600, color: 'var(--success)' }}>{Math.round(prediction.confidence * 100)}%</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Priority</span>
                      <span style={{ fontWeight: 600, color: priorityColor[prediction.priority] }}>{prediction.priority}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Department</span>
                      <span style={{ fontWeight: 600, fontSize: 12, textAlign: 'right', maxWidth: 160 }}>{prediction.department}</span>
                    </div>
                  </div>
                  {/* Confidence bar */}
                  <div style={{ marginTop: 10 }}>
                    <div style={{ height: 4, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', width: `${Math.round(prediction.confidence * 100)}%`,
                        background: 'linear-gradient(90deg, var(--accent), var(--success))',
                        borderRadius: 4, transition: 'width 0.6s ease'
                      }} />
                    </div>
                  </div>

                  {/* Editable category selector */}
                  <div style={{ marginTop: 14, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
                    <label className="form-label" style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>
                      Correct Category (Edit if AI classification is incorrect)
                    </label>
                    <select
                      className="form-input"
                      value={issueType}
                      onChange={(e) => setIssueType(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-primary)',
                        fontSize: 13,
                        textTransform: 'capitalize'
                      }}
                    >
                      {ISSUE_TYPES.map(t => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {lowConfidenceWarning && (
                    <div style={{ marginTop: 12, padding: 10, borderRadius: 'var(--radius-sm)', background: 'rgba(220, 38, 38, 0.12)', border: '1px solid rgba(220, 38, 38, 0.25)', color: 'var(--danger)' }}>
                      <strong>Warning:</strong> {lowConfidenceWarning}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Location */}
            <div className="card">
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} color="var(--accent)" /> Location
              </h3>

              <button type="button" className="btn btn-secondary" onClick={getLocation} disabled={locating} style={{ width: '100%', justifyContent: 'center', marginBottom: 14 }}>
                {locating ? <><div className="spinner spinner-sm" /> Getting location...</> : <><Navigation size={16} /> Use My Location</>}
              </button>

              <div className="form-group">
                <label className="form-label">Latitude</label>
                <input type="number" step="any" className="form-input" placeholder="e.g., 17.3850"
                  value={location.latitude} onChange={(e) => setLocation(prev => ({ ...prev, latitude: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Longitude</label>
                <input type="number" step="any" className="form-input" placeholder="e.g., 78.4867"
                  value={location.longitude} onChange={(e) => setLocation(prev => ({ ...prev, longitude: e.target.value }))} required />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Address (Optional)</label>
                <input type="text" className="form-input" placeholder="Street, Area, City"
                  value={location.address} onChange={(e) => setLocation(prev => ({ ...prev, address: e.target.value }))} />
              </div>
            </div>

            {/* Submit */}
            <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? <><div className="spinner spinner-sm" /> Submitting...</> : <><Send size={18} /> Submit Complaint</>}
            </button>
          </div>
        </div>
      </form>

      <style>{`@media (max-width: 900px) { form > div { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
