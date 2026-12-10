const CodeSubmission = require('../models/codeSubmission.model');
const Project = require('../models/project.model');
const ScanRule = require('../models/scanRule.model');
const ScanResult = require('../models/scanResult.model');
const Vulnerability = require('../models/vulnerability.model');
const { SEVERITY_LEVELS, VULNERABILITY_STATUSES } = require('../utils/constants');
const { isValidObjectId, cleanString, escapeRegex, getPagination } = require('../utils/validation');
const { canAccessProject } = require('../utils/projectAccess');
const { ensureDefaultRules } = require('../utils/defaultRules');
const { runStaticScanForSubmission } = require('../services/scanner.service');

const SCAN_DISCLAIMER = 'Automated static text-pattern matches are potential findings and may produce false positives or false negatives. They are not proof of exploitability or a guarantee that the code is completely secure.';

// POST /api/submissions/:submission_id/scans
const startScan = async (req, res) => {
    let scan;
    try {
        const { submission_id } = req.params;
        if (!isValidObjectId(submission_id)) {
            return res.status(400).json({ message: 'Invalid submission ID' });
        }

        const submission = await CodeSubmission.findById(submission_id);
        if (!submission) {
            return res.status(404).json({ message: 'Code submission not found' });
        }

        const project = await Project.findById(submission.project_id);
        if (!project || !canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to scan this submission' });
        }

        await ensureDefaultRules();
        const enabledRules = await ScanRule.find({ is_enabled: true });

        scan = await ScanResult.create({
            submission_id: submission._id,
            started_at: new Date(),
            scan_status: 'running',
            scan_version: '1.0.0'
        });

        const { findings, severitySummary } = await runStaticScanForSubmission(submission, enabledRules);

        if (findings.length > 0) {
            const docsToInsert = findings.map((item) => ({
                ...item,
                scan_id: scan._id
            }));
            await Vulnerability.insertMany(docsToInsert);
        }

        scan.scan_status = 'completed';
        scan.completed_at = new Date();
        scan.total_findings = findings.length;
        scan.severity_summary = severitySummary;
        await scan.save();

        return res.status(201).json({
            scan,
            disclaimer: SCAN_DISCLAIMER
        });
    } catch (err) {
        if (scan) {
            scan.scan_status = 'failed';
            scan.completed_at = new Date();
            await scan.save();
        }
        return res.status(500).json({ message: 'Error running static vulnerability scan' });
    }
};

// GET /api/scans/:scan_id
const getScanById = async (req, res) => {
    try {
        const { scan_id } = req.params;
        if (!isValidObjectId(scan_id)) {
            return res.status(400).json({ message: 'Invalid scan ID' });
        }

        const scan = await ScanResult.findById(scan_id).populate({
            path: 'submission_id',
            select: 'project_id file_name language file_size is_archive extracted_files submitted_at',
            populate: {
                path: 'project_id',
                select: 'project_name language owner_id assigned_analysts'
            }
        });

        if (!scan || !scan.submission_id || !scan.submission_id.project_id) {
            return res.status(404).json({ message: 'Scan result not found' });
        }

        if (!canAccessProject(scan.submission_id.project_id, req.user)) {
            return res.status(403).json({ message: 'Access denied to this scan result' });
        }

        return res.status(200).json({
            scan,
            disclaimer: SCAN_DISCLAIMER
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching scan result' });
    }
};

// GET /api/projects/:project_id/scans
const getProjectScans = async (req, res) => {
    try {
        const { project_id } = req.params;
        if (!isValidObjectId(project_id)) {
            return res.status(400).json({ message: 'Invalid project ID' });
        }

        const project = await Project.findById(project_id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (!canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to this project' });
        }

        const submissions = await CodeSubmission.find({ project_id }).select('_id');
        const submissionIds = submissions.map((s) => s._id);

        const scans = await ScanResult.find({ submission_id: { $in: submissionIds } })
            .populate('submission_id', 'file_name language is_archive submitted_at')
            .sort({ started_at: -1 });

        return res.status(200).json({ scans });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching project scans' });
    }
};

// GET /api/scans/:scan_id/vulnerabilities
const getScanVulnerabilities = async (req, res) => {
    try {
        const { scan_id } = req.params;
        if (!isValidObjectId(scan_id)) {
            return res.status(400).json({ message: 'Invalid scan ID' });
        }

        const scan = await ScanResult.findById(scan_id);
        if (!scan) {
            return res.status(404).json({ message: 'Scan not found' });
        }

        const submission = await CodeSubmission.findById(scan.submission_id);
        const project = submission ? await Project.findById(submission.project_id) : null;
        if (!project || !canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to scan findings' });
        }

        const { page, limit, skip } = getPagination(req.query);
        const severity = cleanString(req.query.severity);
        const status = cleanString(req.query.status);
        const category = cleanString(req.query.category);
        const fileName = cleanString(req.query.file_name);
        const search = cleanString(req.query.search);

        const filter = { scan_id: scan._id };

        if (severity && SEVERITY_LEVELS.includes(severity)) {
            filter.severity = severity;
        }
        if (status && VULNERABILITY_STATUSES.includes(status)) {
            filter.status = status;
        }
        if (category) {
            filter.category = { $regex: escapeRegex(category), $options: 'i' };
        }
        if (fileName) {
            filter.file_name = { $regex: escapeRegex(fileName), $options: 'i' };
        }
        if (search) {
            const safeSearch = escapeRegex(search);
            filter.$or = [
                { title: { $regex: safeSearch, $options: 'i' } },
                { file_name: { $regex: safeSearch, $options: 'i' } },
                { code_excerpt: { $regex: safeSearch, $options: 'i' } },
                { description: { $regex: safeSearch, $options: 'i' } }
            ];
        }

        const sortFieldMap = {
            severity: 'severity',
            line_number: 'line_number',
            status: 'status',
            created_at: 'created_at'
        };
        const sortBy = sortFieldMap[req.query.sortBy] || 'line_number';
        const sortOrder = req.query.order === 'desc' ? -1 : 1;

        const [vulnerabilities, total] = await Promise.all([
            Vulnerability.find(filter)
                .populate('rule_id', 'rule_code rule_name category')
                .sort({ [sortBy]: sortOrder, line_number: 1 })
                .skip(skip)
                .limit(limit),
            Vulnerability.countDocuments(filter)
        ]);

        return res.status(200).json({
            vulnerabilities,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1,
            disclaimer: SCAN_DISCLAIMER
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching scan vulnerabilities' });
    }
};

module.exports = {
    startScan,
    getScanById,
    getProjectScans,
    getScanVulnerabilities
};
