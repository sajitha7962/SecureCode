const express = require('express');
const router = express.Router();

const {
    getProfile,
    updateProfile,
    getAvatarFile,
    listAnalysts
} = require('../controllers/user.controller');
const { protect } = require('../middlewares/auth.middleware');
const { uploadAvatar } = require('../middlewares/upload.middleware');

router.get('/profile', protect, getProfile);
router.put('/profile', protect, uploadAvatar, updateProfile);
router.get('/analysts', protect, listAnalysts);
router.get('/avatars/:filename', getAvatarFile);

module.exports = router;
