const mongoose = require('mongoose');

const extractedFileSchema = new mongoose.Schema({
    file_name: {
        type: String,
        required: true
    },
    file_path: {
        type: String,
        required: true
    },
    language: {
        type: String,
        required: true
    },
    file_size: {
        type: Number,
        required: true
    }
}, { _id: false });

const codeSubmissionSchema = new mongoose.Schema({
    project_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    submitted_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    file_name: {
        type: String,
        required: true
    },
    file_path: {
        type: String,
        required: true
    },
    language: {
        type: String,
        required: true
    },
    file_size: {
        type: Number,
        required: true
    },
    is_archive: {
        type: Boolean,
        default: false
    },
    extracted_files: {
        type: [extractedFileSchema],
        default: []
    },
    submitted_at: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false
});

const CodeSubmission = mongoose.model('CodeSubmission', codeSubmissionSchema);

module.exports = CodeSubmission;
