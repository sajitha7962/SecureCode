const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');
const Project = require('../models/project.model');
const CodeSubmission = require('../models/codeSubmission.model');
const {
    ALLOWED_SOURCE_EXTENSIONS,
    EXTENSION_LANGUAGE_MAP,
    IGNORED_ZIP_FOLDERS,
    MAX_SOURCE_FILE_SIZE,
    MAX_ZIP_FILES,
    MAX_ZIP_UNCOMPRESSED_SIZE,
    SUBMISSIONS_DIR
} = require('../utils/constants');
const { isValidObjectId, getPagination } = require('../utils/validation');
const { ensureDirExists, isSafeRelativeEntry, resolveSafePath } = require('../utils/pathSafety');
const { canAccessProject, canModifyProject } = require('../utils/projectAccess');

const isIgnoredFolder = (normalizedEntry) => {
    return IGNORED_ZIP_FOLDERS.some((folder) => {
        return normalizedEntry.startsWith(folder) || normalizedEntry.includes(`/${folder}`);
    });
};

// POST /api/projects/:project_id/submissions
const uploadSubmission = async (req, res) => {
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
            return res.status(403).json({ message: 'Only the project owner or admin can upload source code' });
        }

        if (!req.file) {
            return res.status(400).json({ message: 'Please upload a supported source file or .zip archive' });
        }

        const originalName = path.basename(req.file.originalname || 'code.js');
        const ext = path.extname(originalName).toLowerCase();
        const submissionFolder = crypto.randomUUID();
        const folderPath = resolveSafePath(SUBMISSIONS_DIR, submissionFolder);

        if (ext !== '.zip') {
            if (!ALLOWED_SOURCE_EXTENSIONS.includes(ext)) {
                return res.status(400).json({ message: 'Unsupported source file extension' });
            }

            if (req.file.size > MAX_SOURCE_FILE_SIZE) {
                return res.status(400).json({ message: 'Source file must not exceed 5 MB' });
            }

            ensureDirExists(folderPath);
            const storedFileName = `${crypto.randomUUID()}${ext}`;
            const relativeStoredPath = path.join(submissionFolder, storedFileName);
            const diskTargetPath = resolveSafePath(SUBMISSIONS_DIR, relativeStoredPath);

            await fs.promises.writeFile(diskTargetPath, req.file.buffer);

            const language = EXTENSION_LANGUAGE_MAP[ext] || 'unknown';
            const submission = await CodeSubmission.create({
                project_id: project._id,
                submitted_by: req.user.id,
                file_name: originalName,
                file_path: relativeStoredPath,
                language,
                file_size: req.file.size,
                is_archive: false,
                extracted_files: [{
                    file_name: originalName,
                    file_path: relativeStoredPath,
                    language,
                    file_size: req.file.size
                }]
            });

            await submission.populate('submitted_by', 'name email role');
            return res.status(201).json({ submission });
        }

        // Handle .zip archive safely
        let entries;
        try {
            const zip = new AdmZip(req.file.buffer);
            entries = zip.getEntries();
        } catch (zipErr) {
            return res.status(400).json({ message: 'Invalid or corrupted .zip archive' });
        }
        const validFilesToSave = [];
        let totalUncompressedSize = 0;

        for (const entry of entries) {
            if (entry.isDirectory) continue;

            const normalizedEntry = (entry.entryName || '').replace(/\\/g, '/');
            if (!isSafeRelativeEntry(normalizedEntry)) {
                return res.status(400).json({ message: 'Archive rejected: unsafe path traversal entry detected' });
            }

            if (isIgnoredFolder(normalizedEntry)) continue;

            const entryExt = path.extname(normalizedEntry).toLowerCase();
            if (!ALLOWED_SOURCE_EXTENSIONS.includes(entryExt)) continue;

            const dataBuffer = entry.getData();
            totalUncompressedSize += dataBuffer.length;

            if (totalUncompressedSize > MAX_ZIP_UNCOMPRESSED_SIZE) {
                return res.status(400).json({
                    message: 'Archive rejected: total uncompressed source code exceeds 10 MB limit'
                });
            }

            validFilesToSave.push({
                relativeName: normalizedEntry,
                ext: entryExt,
                language: EXTENSION_LANGUAGE_MAP[entryExt] || 'unknown',
                buffer: dataBuffer
            });

            if (validFilesToSave.length > MAX_ZIP_FILES) {
                return res.status(400).json({
                    message: `Archive rejected: maximum ${MAX_ZIP_FILES} supported source files allowed per upload`
                });
            }
        }

        if (validFilesToSave.length === 0) {
            return res.status(400).json({
                message: `No supported source files (${ALLOWED_SOURCE_EXTENSIONS.join(', ')}) found inside archive`
            });
        }

        ensureDirExists(folderPath);
        const extractedRecords = [];

        for (const item of validFilesToSave) {
            const safeStoredName = `${crypto.randomUUID()}${item.ext}`;
            const relativeStoredPath = path.join(submissionFolder, safeStoredName);
            const diskTargetPath = resolveSafePath(SUBMISSIONS_DIR, relativeStoredPath);

            await fs.promises.writeFile(diskTargetPath, item.buffer);

            extractedRecords.push({
                file_name: item.relativeName,
                file_path: relativeStoredPath,
                language: item.language,
                file_size: item.buffer.length
            });
        }

        const uniqueLanguages = [...new Set(extractedRecords.map((f) => f.language))];
        const summaryLanguage = uniqueLanguages.length === 1 ? uniqueLanguages[0] : 'mixed';

        const submission = await CodeSubmission.create({
            project_id: project._id,
            submitted_by: req.user.id,
            file_name: originalName,
            file_path: submissionFolder,
            language: summaryLanguage,
            file_size: req.file.size,
            is_archive: true,
            extracted_files: extractedRecords
        });

        await submission.populate('submitted_by', 'name email role');
        return res.status(201).json({ submission });
    } catch (err) {
        return res.status(500).json({ message: 'Error uploading code submission' });
    }
};

// GET /api/projects/:project_id/submissions
const getProjectSubmissions = async (req, res) => {
    try {
        const { project_id } = req.params;
        if (!isValidObjectId(project_id)) {
            return res.status(400).json({ message: 'Invalid project ID' });
        }

        const project = await Project.findById(project_id);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }

        if (!canAccessProject(project, req.user)) {
            return res.status(403).json({ message: 'Access denied to this project' });
        }

        const { page, limit, skip } = getPagination(req.query);

        const [submissions, total] = await Promise.all([
            CodeSubmission.find({ project_id })
                .populate('submitted_by', 'name email role')
                .sort({ submitted_at: -1 })
                .skip(skip)
                .limit(limit),
            CodeSubmission.countDocuments({ project_id })
        ]);

        return res.status(200).json({
            submissions,
            total,
            page,
            totalPages: Math.ceil(total / limit) || 1
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching project submissions' });
    }
};

module.exports = {
    uploadSubmission,
    getProjectSubmissions
};
