const express = require('express');
const router = express.Router();

const {
    getAllUsers,
    updateUserByAdmin,
    getScanRules,
    createScanRule,
    updateScanRule,
    getPlatformOverview
} = require('../controllers/admin.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');
const { ROLES } = require('../utils/constants');

router.use(protect, authorizeRoles(ROLES.ADMIN));

router.get('/users', getAllUsers);
router.patch('/users/:user_id', updateUserByAdmin);
router.get('/scan-rules', getScanRules);
router.post('/scan-rules', createScanRule);
router.patch('/scan-rules/:rule_id', updateScanRule);
router.get('/overview', getPlatformOverview);

module.exports = router;
