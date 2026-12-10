const express = require('express');
const router = express.Router();

const {
    generateReport,
    listReports,
    downloadReport
} = require('../controllers/report.controller');
const { protect } = require('../middlewares/auth.middleware');

router.post('/scans/:scan_id/reports', protect, generateReport);
router.get('/reports', protect, listReports);
router.get('/reports/:report_id/download', protect, downloadReport);

module.exports = router;
