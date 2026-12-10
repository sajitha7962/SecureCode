const express = require('express');
const router = express.Router();

const {
    startScan,
    getScanById,
    getProjectScans,
    getScanVulnerabilities
} = require('../controllers/scan.controller');
const { protect } = require('../middlewares/auth.middleware');

router.post('/submissions/:submission_id/scans', protect, startScan);
router.get('/projects/:project_id/scans', protect, getProjectScans);
router.get('/scans/:scan_id', protect, getScanById);
router.get('/scans/:scan_id/vulnerabilities', protect, getScanVulnerabilities);

module.exports = router;
