const fs = require('fs');
const path = require('path');

const ensureDirExists = (dirPath) => {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
};

const isSafeRelativeEntry = (entryName) => {
    if (!entryName || typeof entryName !== 'string') return false;
    const normalized = entryName.replace(/\\/g, '/');
    if (normalized.startsWith('/') || /^[A-Za-z]:/.test(normalized)) {
        return false;
    }
    const segments = normalized.split('/');
    if (segments.includes('..')) {
        return false;
    }
    return true;
};

const resolveSafePath = (baseDir, targetPath) => {
    const resolvedBase = path.resolve(baseDir);
    const resolvedTarget = path.resolve(baseDir, targetPath);

    if (
        resolvedTarget !== resolvedBase &&
        !resolvedTarget.startsWith(resolvedBase + path.sep)
    ) {
        throw new Error('Invalid file path detected');
    }

    return resolvedTarget;
};

module.exports = {
    ensureDirExists,
    isSafeRelativeEntry,
    resolveSafePath
};
