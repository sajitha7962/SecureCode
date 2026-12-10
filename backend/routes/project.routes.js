const express = require('express');
const router = express.Router();

const {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
} = require('../controllers/project.controller');
const {
    uploadSubmission,
    getProjectSubmissions
} = require('../controllers/submission.controller');
const { protect } = require('../middlewares/auth.middleware');
const { uploadSourceCode } = require('../middlewares/upload.middleware');

router.use(protect);

router.post('/', createProject);
router.get('/', getProjects);
router.get('/:project_id', getProjectById);
router.put('/:project_id', updateProject);
router.delete('/:project_id', deleteProject);

router.post('/:project_id/submissions', uploadSourceCode, uploadSubmission);
router.get('/:project_id/submissions', getProjectSubmissions);

module.exports = router;
