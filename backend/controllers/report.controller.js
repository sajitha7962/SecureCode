const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Project = require('../models/project.model');
const CodeSubmission = require('../models/codeSubmission.model');
const SecurityReport = require('../models/securityReport.model');
const { REPORTS_DIR, REPORT_FORMATS, ROLES } = require('../utils/constants');
const { isValidObjectId, cleanString, getPagination } = require('../utils/validation');
const { ensureDirExists, resolveSafePath } = require('../utils/pathSafety');
const { canAccessProject } = require('../utils/projectAccess');
const { generateCsvReport, generatePdfReport } = require('../services/report.service');

// POST /api/scans/:scan_id/reports
const generateReport = async (req, res) => {
    try {
        const { scan_id } = req.params;
        if (!isValidObjectId(scan_id)) {
            return res.status(400).json({ message: 'Invalid scan ID' });
        }

        const ScanResult = mongoose.models.ScanResult;
        const Vulnerability = mongoose.models.Vulnerability;

        if (!ScanResult || !Vulnerability) {
            return res.status(503).json({ message: 'Scanner models are not initialized yet' });
        }

        const scan = await ScanResult.findById(scan_id);
        if (!scan) {
            return res.status(404).json({ message: 'Scan not found' });
        }

        const submission = await CodeSubmission.findById(scan.submission_id);
        if (!submission) {
            return res.status(404).json({ message: 'Code submission not found for this scan' });
        }

        const project = await Project.findById(submission.project_id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (!canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to generate a report for this scan' });
        }

        const format = cleanString(req.body.report_format).toLowerCase() || 'pdf';
        if (!REPORT_FORMATS.includes(format)) {
            return res.status(400).json({ message: 'Report format must be csv or pdf' });
        }

        const reportTitle = cleanString(req.body.report_title) ||
            `${project.project_name} - Security Scan Report`;

        const vulnerabilities = await Vulnerability.find({ scan_id: scan._id }).sort({ severity: 1, line_number: 1 });

        ensureDirExists(REPORTS_DIR);
        const safeFileName = `report_${crypto.randomUUID()}.${format}`;
        const filePath = resolveSafePath(REPORTS_DIR, safeFileName);

        if (format === 'csv') {
            await generateCsvReport({ filePath, project, scan, vulnerabilities, reportTitle });
        } else {
            await generatePdfReport({ filePath, project, scan, vulnerabilities, reportTitle });
        }

        const report = await SecurityReport.create({
            project_id: project._id,
            scan_id: scan._id,
            generated_by: req.user.id,
            report_title: reportTitle,
            report_format: format,
            file_url: safeFileName
        });

        await report.populate('project_id', 'project_name language');
        await report.populate('generated_by', 'name email role');

        return res.status(201).json({ report });
    } catch (err) {
        return res.status(500).json({ message: 'Error generating security report' });
    }
};

// GET /api/reports
const listReports = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);
        let projectFilter = {};

        if (req.user.role === ROLES.DEVELOPER) {
            const ownedProjects = await Project.find({ owner_id: req.user.id }).select('_id');
            projectFilter = { project_id: { $in: ownedProjects.map((p) => p._id) } };
        } else if (req.user.role === ROLES.ANALYST) {
            const accessibleProjects = await Project.find({
                $or: [{ assigned_analysts: req.user.id }, { owner_id: req.user.id }]
            }).select('_id');
            projectFilter = { project_id: { $in: accessibleProjects.map((p) => p._id) } };
        }

        if (req.query.project_id && isValidObjectId(req.query.project_id)) {
            const targetProject = await Project.findById(req.query.project_id);
            if (!targetProject || !canAccessProject(targetProject, req.user)) {
                return res.status(403).json({ message: 'Access denied to project reports' });
            }
            projectFilter = { project_id: targetProject._id };
        }

        const [reports, total] = await Promise.all([
            SecurityReport.find(projectFilter)
                .populate('project_id', 'project_name language')
                .populate('generated_by', 'name email role')
                .sort({ generated_at: -1 })
                .skip(skip)
                .limit(limit),
            SecurityReport.countDocuments(projectFilter)
        ]);

        return res.status(200).json({
            reports,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching reports' });
    }
};

// GET /api/reports/:report_id/download
const downloadReport = async (req, res) => {
    try {
        const { report_id } = req.params;
        if (!isValidObjectId(report_id)) {
            return res.status(400).json({ message: 'Invalid report ID' });
        }

        const report = await SecurityReport.findById(report_id);
        if (!report) {
            return res.status(404).json({ message: 'Report not found' });
        }

        const project = await Project.findById(report.project_id);
        if (!project || !canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to download this report' });
        }

        const safeFileName = path.basename(report.file_url || '');
        const filePath = resolveSafePath(REPORTS_DIR, safeFileName);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'Report file is missing on server' });
        }

        const downloadName = `${report.report_title.replace(/[^a-zA-Z0-9_-]/g, '_')}.${report.report_format}`;
        return res.download(filePath, downloadName);
    } catch (err) {
        return res.status(500).json({ message: 'Error downloading report' });
    }
};

module.exports = {
    generateReport,
    listReports,
    downloadReport
};
