const express = require('express');
const router = express.Router();
const {
  createComplaint,
  getMyComplaints,
  getComplaint,
  getAllComplaints,
  updateStatus,
  deleteComplaint,
  getGlobalFeed,
  upvoteComplaint,
  removeUpvote,
  verifyComplaint
} = require('../controllers/complaintController');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', protect, upload.single('image'), createComplaint);
router.get('/my', protect, getMyComplaints);
router.get('/feed', protect, getGlobalFeed);
router.get('/', protect, adminOnly, getAllComplaints);
router.get('/:id', protect, getComplaint);
router.put('/:id/status', protect, adminOnly, updateStatus);
router.post('/:id/upvote', protect, upvoteComplaint);
router.delete('/:id/upvote', protect, removeUpvote);
router.post('/:id/verify', protect, verifyComplaint);
router.delete('/:id', protect, adminOnly, deleteComplaint);

module.exports = router;
