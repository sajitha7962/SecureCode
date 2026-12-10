const User = require('../models/user.model');
const { ALL_ROLES } = require('../utils/constants');
const { isValidObjectId, getPagination, escapeRegex, cleanString } = require('../utils/validation');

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

module.exports = {
    getAllUsers,
    updateUserByAdmin
};
