const Project = require('../models/project.model');
const User = require('../models/user.model');
const { ROLES, PROJECT_STATUSES } = require('../utils/constants');
const { isValidObjectId, cleanString, escapeRegex, getPagination } = require('../utils/validation');
const { canAccessProject, canModifyProject } = require('../utils/projectAccess');

// POST /api/projects
const createProject = async (req, res) => {
    try {
        const projectName = cleanString(req.body.project_name);
        const description = cleanString(req.body.description);
        const language = cleanString(req.body.language).toLowerCase() || 'javascript';
        const repositoryUrl = cleanString(req.body.repository_url);
        const assignedAnalysts = Array.isArray(req.body.assigned_analysts)
            ? req.body.assigned_analysts.filter((id) => isValidObjectId(id))
            : [];

        if (projectName.length < 2 || projectName.length > 120) {
            return res.status(400).json({ message: 'Project name must be between 2 and 120 characters' });
        }

        if (assignedAnalysts.length > 0) {
            const validAnalysts = await User.find({
                _id: { $in: assignedAnalysts },
                role: ROLES.ANALYST,
                is_active: true
            }).select('_id');
            if (validAnalysts.length !== assignedAnalysts.length) {
                return res.status(400).json({ message: 'One or more assigned users are not active security analysts' });
            }
        }

        const project = await Project.create({
            owner_id: req.user.id,
            assigned_analysts: assignedAnalysts,
            project_name: projectName,
            description,
            language,
            repository_url: repositoryUrl,
            status: 'active'
        });

        await project.populate('owner_id', 'name email role');
        await project.populate('assigned_analysts', 'name email role');

        return res.status(201).json({ project });
    } catch (err) {
        return res.status(500).json({ message: 'Error creating project' });
    }
};

// GET /api/projects
const getProjects = async (req, res) => {
    try {
        const { page, limit, skip } = getPagination(req.query);
        const search = cleanString(req.query.search);
        const status = cleanString(req.query.status);

        const filter = {};

        if (req.user.role === ROLES.DEVELOPER) {
            filter.owner_id = req.user.id;
        } else if (req.user.role === ROLES.ANALYST) {
            filter.$or = [
                { assigned_analysts: req.user.id },
                { owner_id: req.user.id }
            ];
        }

        if (status && PROJECT_STATUSES.includes(status)) {
            filter.status = status;
        }

        if (search) {
            const safeSearch = escapeRegex(search);
            const searchCondition = {
                $or: [
                    { project_name: { $regex: safeSearch, $options: 'i' } },
                    { description: { $regex: safeSearch, $options: 'i' } },
                    { language: { $regex: safeSearch, $options: 'i' } }
                ]
            };

            if (filter.$or) {
                filter.$and = [{ $or: filter.$or }, searchCondition];
                delete filter.$or;
            } else {
                filter.$or = searchCondition.$or;
            }
        }

        const [projects, total] = await Promise.all([
            Project.find(filter)
                .populate('owner_id', 'name email role')
                .populate('assigned_analysts', 'name email role')
                .sort({ created_at: -1 })
                .skip(skip)
                .limit(limit),
            Project.countDocuments(filter)
        ]);

        return res.status(200).json({
            projects,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching projects' });
    }
};

// GET /api/projects/:project_id
const getProjectById = async (req, res) => {
    try {
        const { project_id } = req.params;
        if (!isValidObjectId(project_id)) {
            return res.status(400).json({ message: 'Invalid project ID' });
        }

        const project = await Project.findById(project_id)
            .populate('owner_id', 'name email role')
            .populate('assigned_analysts', 'name email role');

        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (!canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to this project' });
        }

        return res.status(200).json({ project });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching project details' });
    }
};

// PUT /api/projects/:project_id
const updateProject = async (req, res) => {
    try {
        const { project_id } = req.params;
        if (!isValidObjectId(project_id)) {
            return res.status(400).json({ message: 'Invalid project ID' });
        }

        const project = await Project.findById(project_id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (!canModifyProject(project, req.user)) {
            return res.status(403).json({ message: 'Only the project owner or admin can update this project' });
        }

        if (req.body.project_name !== undefined) {
            const cleanedName = cleanString(req.body.project_name);
            if (cleanedName.length < 2 || cleanedName.length > 120) {
                return res.status(400).json({ message: 'Project name must be between 2 and 120 characters' });
            }
            project.project_name = cleanedName;
        }

        if (req.body.description !== undefined) project.description = cleanString(req.body.description);
        if (req.body.language !== undefined) project.language = cleanString(req.body.language).toLowerCase();
        if (req.body.repository_url !== undefined) project.repository_url = cleanString(req.body.repository_url);

        if (req.body.status !== undefined) {
            if (!PROJECT_STATUSES.includes(req.body.status)) {
                return res.status(400).json({ message: 'Invalid project status' });
            }
            project.status = req.body.status;
        }

        if (Array.isArray(req.body.assigned_analysts)) {
            const validIds = req.body.assigned_analysts.filter((id) => isValidObjectId(id));
            const analysts = await User.find({
                _id: { $in: validIds },
                role: ROLES.ANALYST,
                is_active: true
            }).select('_id');
            if (analysts.length !== validIds.length) {
                return res.status(400).json({ message: 'All assigned analysts must be active users with the analyst role' });
            }
            project.assigned_analysts = validIds;
        }

        await project.save();
        await project.populate('owner_id', 'name email role');
        await project.populate('assigned_analysts', 'name email role');

        return res.status(200).json({ project });
    } catch (err) {
        return res.status(500).json({ message: 'Error updating project' });
    }
};

// DELETE /api/projects/:project_id
const deleteProject = async (req, res) => {
    try {
        const { project_id } = req.params;
        if (!isValidObjectId(project_id)) {
            return res.status(400).json({ message: 'Invalid project ID' });
        }

        const project = await Project.findById(project_id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (!canModifyProject(project, req.user)) {
            return res.status(403).json({ message: 'Only the project owner or admin can delete this project' });
        }

        await project.deleteOne();
        return res.status(200).json({ message: 'Project deleted successfully' });
    } catch (err) {
        return res.status(500).json({ message: 'Error deleting project' });
    }
};

module.exports = {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
};
