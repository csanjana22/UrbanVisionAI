const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const {
  getPriority,
  getDepartment,
  generateImageHash,
  hammingDistance,
  isWithinProximity
} = require('../utils/classifier');
const { classifyFromImage } = require('../utils/cnnClassifier');

// @desc    Create complaint
// @route   POST /api/complaints
exports.createComplaint = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload an image' });
    }

    const { description, latitude, longitude, address, issueType, confidence } = req.body;

    if (!description || !latitude || !longitude) {
      return res.status(400).json({ success: false, message: 'Description and location are required' });
    }

    const imageUrl = `/uploads/${req.file.filename}`;
    const imagePath = req.file.path;

    // Generate image hash for duplicate detection
    const imageHash = await generateImageHash(imagePath);

    // Classify issue from image using CNN (use client prediction if already provided)
    let finalIssueType = issueType || 'other';
    let finalConfidence = parseFloat(confidence) || 0;

    if (!issueType || !confidence) {
      const classification = await classifyFromImage(imagePath);
      finalIssueType = classification.issueType;
      finalConfidence = classification.confidence;
    }

    const priority = getPriority(finalIssueType);
    const department = getDepartment(finalIssueType);

    // Reject too-low confidence irrelevant images to avoid spam/unhelpful complaints
    const lowConfidenceThreshold = 0.3;
    if (finalIssueType === 'other' && finalConfidence <= lowConfidenceThreshold) {
      return res.status(400).json({
        success: false,
        message: 'Complaint not accepted: AI confidence too low (<= 30%) and issue could not be recognized. Please provide a clearer image of the urban issue.'
      });
    }

    // --- Duplicate Detection ---
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);

    // Find complaints within a wider radius first
    const nearbyComplaints = await Complaint.find({
      isDuplicate: false,
      issueType: finalIssueType,
      'location.latitude': { $gte: lat - 0.005, $lte: lat + 0.005 },
      'location.longitude': { $gte: lng - 0.005, $lte: lng + 0.005 }
    }).sort({ createdAt: -1 }).limit(20);

    for (const existing of nearbyComplaints) {
      const locationMatch = isWithinProximity(
        { latitude: lat, longitude: lng },
        existing.location,
        150
      );

      const hashDist = hammingDistance(imageHash, existing.imageHash);
      const imageMatch = hashDist < 15; // within 15 bits = ~similar image

      if (locationMatch && imageMatch && finalIssueType === existing.issueType) {
        // Automatically upvote the existing complaint for the submitting user
        const hasVoted = existing.upvotes.some(id => id.toString() === req.user._id.toString());
        if (!hasVoted) {
          existing.upvotes.push(req.user._id);
          await existing.save();
        }

        // It's a duplicate
        await Notification.create({
          user: req.user._id,
          title: 'Duplicate Complaint Detected',
          message: `Your complaint is similar to existing complaint ${existing.complaintId}. We have automatically upvoted it on your behalf to register your support.`,
          type: 'warning',
          complaintId: existing.complaintId
        });

        return res.status(200).json({
          success: true,
          isDuplicate: true,
          message: 'A similar complaint already exists in this area. We have registered your support as an upvote.',
          existingComplaint: existing,
          complaint: existing
        });
      }
    }

    // Create new complaint
    const complaint = await Complaint.create({
      user: req.user._id,
      description,
      imageUrl,
      imageHash,
      location: { latitude: lat, longitude: lng, address: address || '' },
      issueType: finalIssueType,
      confidence: finalConfidence,
      priority,
      department,
      statusHistory: [{
        status: 'Submitted',
        updatedBy: req.user._id,
        comment: 'Complaint submitted successfully'
      }]
    });

    await complaint.populate('user', 'name email');

    // Send notification
    await Notification.create({
      user: req.user._id,
      title: 'Complaint Submitted Successfully!',
      message: `Your complaint (${complaint.complaintId}) about "${finalIssueType}" has been submitted. Priority: ${priority}. Assigned to: ${department}.`,
      type: 'success',
      complaintId: complaint.complaintId
    });

    res.status(201).json({
      success: true,
      isDuplicate: false,
      message: 'Complaint submitted successfully',
      complaint
    });
  } catch (error) {
    console.error('Create complaint error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user's complaints
// @route   GET /api/complaints/my
exports.getMyComplaints = async (req, res) => {
  try {
    const { status, priority, page = 1, limit = 10 } = req.query;
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const total = await Complaint.countDocuments(filter);
    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'name email');

    res.json({
      success: true,
      complaints,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single complaint
// @route   GET /api/complaints/:id
exports.getComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findOne({
      $or: [{ _id: req.params.id.length === 24 ? req.params.id : null }, { complaintId: req.params.id }]
    }).populate('user', 'name email')
      .populate('statusHistory.updatedBy', 'name role')
      .populate('verifications.user', 'name role');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    // Only allow user to see their own, or admin to see all
    if (req.user.role !== 'admin' && complaint.user._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all complaints (admin)
// @route   GET /api/complaints
exports.getAllComplaints = async (req, res) => {
  try {
    const { status, priority, issueType, department, page = 1, limit = 20, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (issueType) filter.issueType = issueType;
    if (department) filter.department = department;
    if (search) filter.$or = [
      { complaintId: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } }
    ];

    const total = await Complaint.countDocuments(filter);
    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'name email');

    res.json({
      success: true,
      complaints,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update complaint status (admin)
// @route   PUT /api/complaints/:id/status
exports.updateStatus = async (req, res) => {
  try {
    const { status, comment, department, assignedTo } = req.body;
    const complaint = await Complaint.findById(req.params.id).populate('user', 'name email');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const oldStatus = complaint.status;
    complaint.status = status || complaint.status;
    if (department) complaint.department = department;
    if (assignedTo) complaint.assignedTo = assignedTo;

    complaint.statusHistory.push({
      status: complaint.status,
      updatedBy: req.user._id,
      comment: comment || `Status updated to ${complaint.status}`
    });

    await complaint.save();

    // Notify user if status changed
    if (status && status !== oldStatus) {
      const statusMessages = {
        'In Progress': 'Your complaint is now being actively worked on.',
        'Resolved': 'Great news! Your complaint has been resolved.',
        'Rejected': 'Your complaint has been reviewed and rejected. Please contact the municipal office for more info.'
      };

      await Notification.create({
        user: complaint.user._id,
        title: `Complaint ${complaint.complaintId} - Status Updated`,
        message: statusMessages[status] || `Your complaint status changed to: ${status}`,
        type: status === 'Resolved' ? 'success' : status === 'Rejected' ? 'error' : 'info',
        complaintId: complaint.complaintId
      });
    }

    res.json({ success: true, message: 'Complaint updated', complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete complaint (admin)
// @route   DELETE /api/complaints/:id
exports.deleteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findByIdAndDelete(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }
    res.json({ success: true, message: 'Complaint deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get global feed of all complaints
// @route   GET /api/complaints/feed
exports.getGlobalFeed = async (req, res) => {
  try {
    const { page = 1, limit = 20, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;
    
    // If sorting by priority, use dynamic priority
    if (sortBy === 'priority') {
      // For now, sort by vote count as proxy for priority
      sortOptions['upvotes'] = sortOrder === 'asc' ? 1 : -1;
    }

    const total = await Complaint.countDocuments({ isDuplicate: false });
    const complaints = await Complaint.find({ isDuplicate: false })
      .sort(sortOptions)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'name email')
      .populate('upvotes', 'name'); // Include upvoters for checking if user already voted

    res.json({
      success: true,
      complaints,
      pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upvote a complaint
// @route   POST /api/complaints/:id/upvote
exports.upvoteComplaint = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const userId = req.user._id;
    const hasVoted = complaint.upvotes.some(id => id.toString() === userId.toString());

    if (hasVoted) {
      return res.status(400).json({ success: false, message: 'You have already upvoted this complaint' });
    }

    complaint.upvotes.push(userId);
    await complaint.save();

    // Populate for response
    await complaint.populate('user', 'name email');
    await complaint.populate('upvotes', 'name');

    res.json({ 
      success: true, 
      message: 'Complaint upvoted successfully',
      complaint 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Remove upvote from a complaint
// @route   DELETE /api/complaints/:id/upvote
exports.removeUpvote = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const userId = req.user._id;
    const voteIndex = complaint.upvotes.findIndex(id => id.toString() === userId.toString());

    if (voteIndex === -1) {
      return res.status(400).json({ success: false, message: 'You have not upvoted this complaint' });
    }

    complaint.upvotes.splice(voteIndex, 1);
    await complaint.save();

    // Populate for response
    await complaint.populate('user', 'name email');
    await complaint.populate('upvotes', 'name');

    res.json({ 
      success: true, 
      message: 'Upvote removed successfully',
      complaint 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify a complaint (Resolved / Still Broken)
// @route   POST /api/complaints/:id/verify
exports.verifyComplaint = async (req, res) => {
  try {
    const { status, comment } = req.body;
    
    if (!status || !['Resolved', 'Still Broken'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid verification status (Resolved or Still Broken)' });
    }

    const complaint = await Complaint.findById(req.params.id);
    
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    const userId = req.user._id;

    // Check if user has already verified this complaint
    const existingIndex = complaint.verifications.findIndex(v => v.user.toString() === userId.toString());

    if (existingIndex !== -1) {
      complaint.verifications[existingIndex].status = status;
      complaint.verifications[existingIndex].comment = comment || '';
      complaint.verifications[existingIndex].timestamp = new Date();
    } else {
      complaint.verifications.push({
        user: userId,
        status,
        comment: comment || ''
      });
    }

    await complaint.save();

    // Populate for response
    await complaint.populate('user', 'name email');
    await complaint.populate('statusHistory.updatedBy', 'name role');
    await complaint.populate('verifications.user', 'name role');

    res.json({ 
      success: true, 
      message: 'Verification submitted successfully',
      complaint 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
