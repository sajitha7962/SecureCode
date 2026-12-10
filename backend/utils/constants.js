const path = require('path');

const ROLES = {
    DEVELOPER: 'developer',
    ANALYST: 'analyst',
    ADMIN: 'admin'
};

const ALL_ROLES = [ROLES.DEVELOPER, ROLES.ANALYST, ROLES.ADMIN];

const PROJECT_STATUSES = ['active', 'archived', 'completed'];

const ALLOWED_SOURCE_EXTENSIONS = ['.js', '.jsx', '.ts', '.py', '.java', '.php'];

const EXTENSION_LANGUAGE_MAP = {
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.ts': 'typescript',
    '.py': 'python',
    '.java': 'java',
    '.php': 'php'
};

const SEVERITY_LEVELS = ['Critical', 'High', 'Medium', 'Low'];

const VULNERABILITY_STATUSES = [
    'Open',
    'Confirmed',
    'In Progress',
    'Resolved',
    'False Positive'
];

const REPORT_FORMATS = ['csv', 'pdf'];

const UPLOAD_ROOT = path.resolve(__dirname, '..', 'uploads');
const AVATARS_DIR = path.join(UPLOAD_ROOT, 'avatars');
const SUBMISSIONS_DIR = path.join(UPLOAD_ROOT, 'submissions');
const REPORTS_DIR = path.join(UPLOAD_ROOT, 'reports');

const MAX_SOURCE_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_AVATAR_FILE_SIZE = 2 * 1024 * 1024; // 2 MB
const MAX_ZIP_FILES = 30;
const MAX_ZIP_UNCOMPRESSED_SIZE = 10 * 1024 * 1024; // 10 MB

const IGNORED_ZIP_FOLDERS = [
    'node_modules/',
    '.git/',
    'dist/',
    'build/',
    '__pycache__/',
    '.next/',
    'vendor/'
];

module.exports = {
    ROLES,
    ALL_ROLES,
    PROJECT_STATUSES,
    ALLOWED_SOURCE_EXTENSIONS,
    EXTENSION_LANGUAGE_MAP,
    SEVERITY_LEVELS,
    VULNERABILITY_STATUSES,
    REPORT_FORMATS,
    UPLOAD_ROOT,
    AVATARS_DIR,
    SUBMISSIONS_DIR,
    REPORTS_DIR,
    MAX_SOURCE_FILE_SIZE,
    MAX_AVATAR_FILE_SIZE,
    MAX_ZIP_FILES,
    MAX_ZIP_UNCOMPRESSED_SIZE,
    IGNORED_ZIP_FOLDERS
};
