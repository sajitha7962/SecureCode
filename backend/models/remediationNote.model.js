const mongoose = require('mongoose');
const { VULNERABILITY_STATUSES } = require('../utils/constants');

const remediationNoteSchema = new mongoose.Schema({
    vulnerability_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vulnerability',
        required: true
    },
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    note: {
        type: String,
        required: true,
        trim: true,
        maxlength: 1000
    },
    previous_status: {
        type: String,
        enum: VULNERABILITY_STATUSES,
        required: true
    },
    new_status: {
        type: String,
        enum: VULNERABILITY_STATUSES,
        required: true
    },
    created_at: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false
});

const RemediationNote = mongoose.model('RemediationNote', remediationNoteSchema);

module.exports = RemediationNote;
