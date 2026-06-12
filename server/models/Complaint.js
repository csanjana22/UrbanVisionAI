const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const statusHistorySchema = new mongoose.Schema({
  status: { type: String, required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  comment: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
});

const verificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['Resolved', 'Still Broken'], required: true },
  comment: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
});

const complaintSchema = new mongoose.Schema({
  complaintId: { type: String, default: () => 'SC-' + uuidv4().split('-')[0].toUpperCase(), unique: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  description: { type: String, required: true },
  imageUrl: { type: String, required: true },
  imageHash: { type: String, default: '' },
  location: {
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    address: { type: String, default: '' }
  },
  issueType: {
    type: String,
    enum: ['pothole', 'garbage', 'electric', 'tree', 'water', 'road', 'building', 'other'],
    default: 'other'
  },
  confidence: { type: Number, default: 0 },
  priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Low' },
  department: { type: String, default: 'General Municipal' },
  status: {
    type: String,
    enum: ['Submitted', 'In Progress', 'Resolved', 'Rejected'],
    default: 'Submitted'
  },
  statusHistory: [statusHistorySchema],
  upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  verifications: [verificationSchema],
  isDuplicate: { type: Boolean, default: false },
  duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', default: null },
  assignedTo: { type: String, default: '' },
  adminNotes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

complaintSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

// Virtual for vote count
complaintSchema.virtual('voteCount').get(function() {
  return this.upvotes.length;
});

// Virtual for dynamic priority based on votes
complaintSchema.virtual('dynamicPriority').get(function() {
  const votes = this.upvotes.length;
  if (votes >= 10) return 'High';
  if (votes >= 5) return 'Medium';
  return 'Low';
});

// Ensure virtual fields are serialized
complaintSchema.set('toJSON', { virtuals: true });
complaintSchema.set('toObject', { virtuals: true });

// Index for geospatial queries
complaintSchema.index({ 'location.latitude': 1, 'location.longitude': 1 });
complaintSchema.index({ imageHash: 1 });
complaintSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Complaint', complaintSchema);
