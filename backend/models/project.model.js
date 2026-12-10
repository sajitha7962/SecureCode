const mongoose = require('mongoose');
const { PROJECT_STATUSES } = require('../utils/constants');

const projectSchema = new mongoose.Schema({
    owner_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    assigned_analysts: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    project_name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 120
    },
    description: {
        type: String,
        default: '',
        trim: true,
        maxlength: 1000
    },
    language: {
        type: String,
        default: 'javascript',
        trim: true,
        lowercase: true
    },
    repository_url: {
        type: String,
        default: '',
        trim: true
    },
    status: {
        type: String,
        enum: PROJECT_STATUSES,
        default: 'active'
    }
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const Project = mongoose.model('Project', projectSchema);

module.exports = Project;
