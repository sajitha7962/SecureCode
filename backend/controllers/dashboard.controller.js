const Project = require('../models/project.model');
const CodeSubmission = require('../models/codeSubmission.model');
const ScanResult = require('../models/scanResult.model');
const Vulnerability = require('../models/vulnerability.model');
const { ROLES } = require('../utils/constants');

// GET /api/dashboard
const getDashboardSummary = async (req, res) => {
    try {
        const projectFilter = {};
        if (req.user.role === ROLES.DEVELOPER) {
            projectFilter.owner_id = req.user.id;
        } else if (req.user.role === ROLES.ANALYST) {
            projectFilter.$or = [
                { assigned_analysts: req.user.id },
                { owner_id: req.user.id }
            ];
        }

        const projects = await Project.find(projectFilter).select('_id project_name');
        const projectIds = projects.map((p) => p._id);

        const submissions = await CodeSubmission.find({ project_id: { $in: projectIds } }).select('_id');
        const submissionIds = submissions.map((s) => s._id);

        const allScans = await ScanResult.find({ submission_id: { $in: submissionIds } }).select('_id');
        const scanIds = allScans.map((s) => s._id);

        const [recentScans, recentFindings, severityGroups] = await Promise.all([
            ScanResult.find({ submission_id: { $in: submissionIds } })
                .populate({
                    path: 'submission_id',
                    select: 'file_name language project_id',
                    populate: { path: 'project_id', select: 'project_name' }
                })
                .sort({ started_at: -1 })
                .limit(5),
            Vulnerability.find({ scan_id: { $in: scanIds } })
                .sort({ created_at: -1 })
                .limit(6),
            Vulnerability.aggregate([
                { $match: { scan_id: { $in: scanIds } } },
                { $group: { _id: '$severity', count: { $sum: 1 } } }
            ])
        ]);

        const severitySummary = { Critical: 0, High: 0, Medium: 0, Low: 0 };
        for (const row of severityGroups) {
            if (severitySummary[row._id] !== undefined) {
                severitySummary[row._id] = row.count;
            }
        }

        return res.status(200).json({
            projectCount: projects.length,
            submissionCount: submissions.length,
            scanCount: allScans.length,
            severitySummary,
            recentScans,
            recentFindings
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching dashboard summary' });
    }
};

module.exports = { getDashboardSummary };
