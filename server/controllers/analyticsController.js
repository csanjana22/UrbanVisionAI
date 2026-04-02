const Complaint = require('../models/Complaint');
const User = require('../models/User');

// @desc    Get analytics data
// @route   GET /api/analytics
exports.getAnalytics = async (req, res) => {
  try {
    const [
      totalComplaints,
      statusCounts,
      priorityCounts,
      issueTypeCounts,
      departmentCounts,
      recentTrend,
      totalUsers,
      resolvedCount
    ] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$priority', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$issueType', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Complaint.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      Complaint.aggregate([
        {
          $group: {
            _id: {
              year: { $year: '$createdAt' },
              month: { $month: '$createdAt' },
              day: { $dayOfMonth: '$createdAt' }
            },
            count: { $sum: 1 }
          }
        },
        { $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 } },
        { $limit: 30 }
      ]),
      User.countDocuments({ role: 'user' }),
      Complaint.countDocuments({ status: 'Resolved' })
    ]);

    // Location heatmap data (only unresolved issues)
    const locationData = await Complaint.find(
      { status: { $in: ['Submitted', 'In Progress'] } },
      { 'location.latitude': 1, 'location.longitude': 1, issueType: 1, priority: 1, status: 1 }
    ).limit(500);

    res.json({
      success: true,
      analytics: {
        summary: {
          total: totalComplaints,
          users: totalUsers,
          resolved: resolvedCount,
          resolutionRate: totalComplaints > 0 ? ((resolvedCount / totalComplaints) * 100).toFixed(1) : 0
        },
        byStatus: statusCounts.map(s => ({ name: s._id, value: s.count })),
        byPriority: priorityCounts.map(p => ({ name: p._id, value: p.count })),
        byIssueType: issueTypeCounts.map(i => ({ name: i._id, value: i.count })),
        byDepartment: departmentCounts.map(d => ({ name: d._id, value: d.count })),
        trend: recentTrend.reverse().map(t => ({
          date: `${t._id.year}-${String(t._id.month).padStart(2, '0')}-${String(t._id.day).padStart(2, '0')}`,
          count: t.count
        })),
        heatmapData: locationData.map(c => ({
          lat: c.location.latitude,
          lng: c.location.longitude,
          type: c.issueType,
          priority: c.priority,
          status: c.status
        }))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user's personal stats
// @route   GET /api/analytics/my
exports.getMyStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const [total, byStatus, byPriority] = await Promise.all([
      Complaint.countDocuments({ user: userId }),
      Complaint.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Complaint.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$priority', count: { $sum: 1 } } }
      ])
    ]);

    res.json({
      success: true,
      stats: {
        total,
        byStatus: byStatus.map(s => ({ name: s._id, value: s.count })),
        byPriority: byPriority.map(p => ({ name: p._id, value: p.count }))
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
