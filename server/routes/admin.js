const express = require('express');
const router = express.Router();
const { protect, adminOnly } = require('../middleware/auth');
const User = require('../models/User');
const Complaint = require('../models/Complaint');

// Get all users (admin)
router.get('/users', protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find({ role: 'user' }).sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get dashboard summary (admin)
router.get('/dashboard', protect, adminOnly, async (req, res) => {
  try {
    const [total, pending, inProgress, resolved, rejected, high, medium, low] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.countDocuments({ status: 'Submitted' }),
      Complaint.countDocuments({ status: 'In Progress' }),
      Complaint.countDocuments({ status: 'Resolved' }),
      Complaint.countDocuments({ status: 'Rejected' }),
      Complaint.countDocuments({ priority: 'High' }),
      Complaint.countDocuments({ priority: 'Medium' }),
      Complaint.countDocuments({ priority: 'Low' })
    ]);

    const recentComplaints = await Complaint.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('user', 'name email');

    res.json({
      success: true,
      dashboard: {
        stats: { total, pending, inProgress, resolved, rejected, high, medium, low },
        recentComplaints
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
