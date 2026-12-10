const express = require('express');
const router = express.Router();

const { getDashboardSummary } = require('../controllers/dashboard.controller');
const { protect } = require('../middlewares/auth.middleware');

router.get('/', protect, getDashboardSummary);

module.exports = router;
