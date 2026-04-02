const express = require('express');
const router = express.Router();
const { getAnalytics, getMyStats } = require('../controllers/analyticsController');
const { protect, adminOnly } = require('../middleware/auth');

router.get('/', protect, adminOnly, getAnalytics);
router.get('/my', protect, getMyStats);

module.exports = router;
