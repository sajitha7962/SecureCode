const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const User = require('../models/user.model');
const UserProfile = require('../models/userProfile.model');
const { AVATARS_DIR, ROLES } = require('../utils/constants');
const { ensureDirExists, resolveSafePath } = require('../utils/pathSafety');
const { cleanString } = require('../utils/validation');

const MIME_TO_EXT = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp'
};

// GET /api/users/profile
const getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('name email role is_active created_at');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        let profile = await UserProfile.findOne({ user_id: req.user.id });
        if (!profile) {
            profile = await UserProfile.create({ user_id: req.user.id });
        }

        return res.status(200).json({ user, profile });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching profile' });
    }
};

// PUT /api/users/profile
const updateProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (req.body.name !== undefined) {
            const cleanedName = cleanString(req.body.name);
            if (cleanedName.length < 2 || cleanedName.length > 80) {
                return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
            }
            user.name = cleanedName;
            await user.save();
        }

        let profile = await UserProfile.findOne({ user_id: req.user.id });
        if (!profile) {
            profile = new UserProfile({ user_id: req.user.id });
        }

        if (req.body.phone !== undefined) profile.phone = cleanString(req.body.phone);
        if (req.body.organization !== undefined) profile.organization = cleanString(req.body.organization);
        if (req.body.designation !== undefined) profile.designation = cleanString(req.body.designation);

        if (req.file) {
            ensureDirExists(AVATARS_DIR);
            const ext = MIME_TO_EXT[req.file.mimetype] || '.png';
            const fileName = `${crypto.randomUUID()}${ext}`;
            const targetPath = resolveSafePath(AVATARS_DIR, fileName);

            await fs.promises.writeFile(targetPath, req.file.buffer);

            if (profile.profile_image) {
                const oldFile = path.basename(profile.profile_image);
                try {
                    const oldPath = resolveSafePath(AVATARS_DIR, oldFile);
                    if (fs.existsSync(oldPath)) {
                        await fs.promises.unlink(oldPath);
                    }
                } catch (cleanupErr) {
                    // Ignore missing old avatar cleanup errors
                }
            }

            profile.profile_image = `/api/users/avatars/${fileName}`;
        }

        await profile.save();

        return res.status(200).json({
            message: 'Profile updated successfully',
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                is_active: user.is_active
            },
            profile
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error updating profile' });
    }
};

// GET /api/users/avatars/:filename
const getAvatarFile = async (req, res) => {
    try {
        const safeName = path.basename(req.params.filename || '');
        if (!safeName) {
            return res.status(400).json({ message: 'Invalid avatar filename' });
        }

        const filePath = resolveSafePath(AVATARS_DIR, safeName);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: 'Avatar not found' });
        }

        return res.sendFile(filePath);
    } catch (err) {
        return res.status(400).json({ message: 'Invalid avatar path' });
    }
};

// GET /api/users/analysts (list active analysts for project assignment)
const listAnalysts = async (req, res) => {
    try {
        const analysts = await User.find({
            role: ROLES.ANALYST,
            is_active: true
        })
            .select('name email role')
            .sort({ name: 1 });

        return res.status(200).json({ analysts });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching analysts' });
    }
};

module.exports = {
    getProfile,
    updateProfile,
    getAvatarFile,
    listAnalysts
};
