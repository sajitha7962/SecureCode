const path = require('path');
const multer = require('multer');
const {
    ALLOWED_SOURCE_EXTENSIONS,
    MAX_AVATAR_FILE_SIZE,
    MAX_ZIP_UNCOMPRESSED_SIZE
} = require('../utils/constants');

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

const sourceFileFilter = (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedWithZip = [...ALLOWED_SOURCE_EXTENSIONS, '.zip'];
    if (allowedWithZip.includes(ext)) {
        cb(null, true);
    } else {
        cb(new Error(`Unsupported file type. Allowed: ${allowedWithZip.join(', ')}`), false);
    }
};

const sourceUploader = multer({
    storage: multer.memoryStorage(),
    fileFilter: sourceFileFilter,
    limits: { fileSize: MAX_ZIP_UNCOMPRESSED_SIZE }
});

const uploadSourceCode = (req, res, next) => {
    sourceUploader.single('file')(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ message: 'Uploaded file must not exceed 10 MB' });
            }
            return res.status(400).json({ message: err.message });
        }
        if (err) {
            return res.status(400).json({ message: err.message });
        }
        next();
    });
};

module.exports = {
    uploadAvatar,
    uploadSourceCode
};
