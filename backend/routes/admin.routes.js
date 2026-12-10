const express = require('express');
const router = express.Router();

const { getAllUsers, updateUserByAdmin } = require('../controllers/admin.controller');
const { protect } = require('../middlewares/auth.middleware');
const { authorizeRoles } = require('../middlewares/role.middleware');
const { ROLES } = require('../utils/constants');

router.use(protect, authorizeRoles(ROLES.ADMIN));

router.get('/users', getAllUsers);
router.patch('/users/:user_id', updateUserByAdmin);

module.exports = router;
