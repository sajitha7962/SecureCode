const multer = require('multer');
const { MAX_AVATAR_FILE_SIZE } = require('../utils/constants');

const avatarStorage = multer.memoryStorage();

const avatarFileFilter = (req, file, cb) => {
    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only PNG, JPG, and WebP images are allowed for profile photos'), false);
    }
};

const avatarUploader = multer({
    storage: avatarStorage,
    fileFilter: avatarFileFilter,
    limits: { fileSize: MAX_AVATAR_FILE_SIZE }
});

const uploadAvatar = (req, res, next) => {
    avatarUploader.single('profile_image')(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ message: 'Profile image must not exceed 2 MB' });
            }
            return res.status(400).json({ message: err.message });
        }
        if (err) {
            return res.status(400).json({ message: err.message });
        }
        next();
    });
};

module.exports = { uploadAvatar };
