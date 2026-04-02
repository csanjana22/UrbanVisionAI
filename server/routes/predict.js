const express = require('express');
const router = express.Router();
const { predictIssue } = require('../controllers/predictController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.post('/', protect, upload.single('image'), predictIssue);

module.exports = router;
