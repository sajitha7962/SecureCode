const User = require('../models/user.model');
const ScanRule = require('../models/scanRule.model');
const Project = require('../models/project.model');
const ScanResult = require('../models/scanResult.model');
const Vulnerability = require('../models/vulnerability.model');
const { ALL_ROLES, SEVERITY_LEVELS } = require('../utils/constants');
const { isValidObjectId, getPagination, escapeRegex, cleanString } = require('../utils/validation');
const { ensureDefaultRules } = require('../utils/defaultRules');

// GET /api/admin/users
const getAllUsers = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);
        const search = cleanString(req.query.search);
        const role = cleanString(req.query.role);

        const filter = {};
        if (role && ALL_ROLES.includes(role)) {
            filter.role = role;
        }
        if (search) {
            const safeSearch = escapeRegex(search);
            filter.$or = [
                { name: { $regex: safeSearch, $options: 'i' } },
                { email: { $regex: safeSearch, $options: 'i' } }
            ];
        }

        const [users, total] = await Promise.all([
            User.find(filter)
                .select('name email role is_active created_at')
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit),
            User.countDocuments(filter)
        ]);

        return res.status(200).json({
            users,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching users' });
    }
};

// PATCH /api/admin/users/:user_id
const updateUserByAdmin = async (req, res) => {
    try {
        const { user_id } = req.params;
        if (!isValidObjectId(user_id)) {
            return res.status(400).json({ message: 'Invalid user ID' });
        }

        const user = await User.findById(user_id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const { role, is_active } = req.body;

        if (user._id.toString() === req.user.id && is_active === false) {
            return res.status(400).json({ message: 'Administrators cannot deactivate their own account' });
        }

        if (role !== undefined) {
            if (!ALL_ROLES.includes(role)) {
                return res.status(400).json({ message: 'Invalid role specified' });
            }
            user.role = role;
        }

        if (is_active !== undefined) {
            if (typeof is_active !== 'boolean') {
                return res.status(400).json({ message: 'is_active must be a boolean' });
            }
            user.is_active = is_active;
        }

        await user.save();

        return res.status(200).json({
            message: 'User updated successfully',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                is_active: user.is_active,
                created_at: user.created_at
            }
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error updating user' });
    }
};

// GET /api/admin/scan-rules
const getScanRules = async (req, res) => {
    try {
        await ensureDefaultRules();

        const rules = await ScanRule.find().sort({ rule_code: 1 });
        return res.status(200).json({ rules });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching scan rules' });
    }
};

// POST /api/admin/scan-rules
const createScanRule = async (req, res) => {
    try {
        const ruleCode = cleanString(req.body.rule_code).toUpperCase();
        const ruleName = cleanString(req.body.rule_name);
        const language = cleanString(req.body.language).toLowerCase();
        const category = cleanString(req.body.category);
        const pattern = typeof req.body.pattern === 'string' ? req.body.pattern.trim() : '';
        const severity = cleanString(req.body.severity) || 'Medium';
        const description = cleanString(req.body.description);
        const remediation = cleanString(req.body.remediation);

        if (!ruleCode || !ruleName || !language || !category || !pattern || !description || !remediation) {
            return res.status(400).json({ message: 'All scan rule fields are required' });
        }

        if (!SEVERITY_LEVELS.includes(severity)) {
            return res.status(400).json({ message: 'Invalid severity level' });
        }

        try {
            new RegExp(pattern, 'i');
        } catch (regexErr) {
            return res.status(400).json({ message: 'Pattern must be a valid regular expression' });
        }

        const existing = await ScanRule.findOne({ rule_code: ruleCode });
        if (existing) {
            return res.status(400).json({ message: 'A scan rule with this rule_code already exists' });
        }

        const rule = await ScanRule.create({
            rule_code: ruleCode,
            rule_name: ruleName,
            language,
            category,
            pattern,
            severity,
            description,
            remediation,
            is_enabled: req.body.is_enabled !== undefined ? Boolean(req.body.is_enabled) : true
        });

        return res.status(201).json({ rule });
    } catch (err) {
        return res.status(500).json({ message: 'Error creating scan rule' });
    }
};

// PATCH /api/admin/scan-rules/:rule_id
const updateScanRule = async (req, res) => {
    try {
        const { rule_id } = req.params;
        if (!isValidObjectId(rule_id)) {
            return res.status(400).json({ message: 'Invalid rule ID' });
        }

        const rule = await ScanRule.findById(rule_id);
        if (!rule) {
            return res.status(404).json({ message: 'Scan rule not found' });
        }

        if (req.body.rule_name !== undefined) rule.rule_name = cleanString(req.body.rule_name);
        if (req.body.language !== undefined) rule.language = cleanString(req.body.language).toLowerCase();
        if (req.body.category !== undefined) rule.category = cleanString(req.body.category);
        if (req.body.description !== undefined) rule.description = cleanString(req.body.description);
        if (req.body.remediation !== undefined) rule.remediation = cleanString(req.body.remediation);

        if (req.body.severity !== undefined) {
            if (!SEVERITY_LEVELS.includes(req.body.severity)) {
                return res.status(400).json({ message: 'Invalid severity level' });
            }
            rule.severity = req.body.severity;
        }

        if (req.body.pattern !== undefined) {
            const newPattern = String(req.body.pattern).trim();
            try {
                new RegExp(newPattern, 'i');
            } catch (regexErr) {
                return res.status(400).json({ message: 'Pattern must be a valid regular expression' });
            }
            rule.pattern = newPattern;
        }

        if (req.body.is_enabled !== undefined) {
            if (typeof req.body.is_enabled !== 'boolean') {
                return res.status(400).json({ message: 'is_enabled must be a boolean' });
            }
            rule.is_enabled = req.body.is_enabled;
        }

        await rule.save();
        return res.status(200).json({ rule });
    } catch (err) {
        return res.status(500).json({ message: 'Error updating scan rule' });
    }
};

// GET /api/admin/overview
const getPlatformOverview = async (req, res) => {
    try {
        const [totalUsers, totalProjects, totalScans, totalVulnerabilities, enabledRules] = await Promise.all([
            User.countDocuments(),
            Project.countDocuments(),
            ScanResult.countDocuments(),
            Vulnerability.countDocuments(),
            ScanRule.countDocuments({ is_enabled: true })
        ]);

        return res.status(200).json({
            overview: {
                totalUsers,
                totalProjects,
                totalScans,
                totalVulnerabilities,
                enabledRules
            }
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching platform overview' });
    }
};

module.exports = {
    getAllUsers,
    updateUserByAdmin,
    getScanRules,
    createScanRule,
    updateScanRule,
    getPlatformOverview
};
