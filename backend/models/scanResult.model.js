const mongoose = require('mongoose');

const scanResultSchema = new mongoose.Schema({
    submission_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CodeSubmission',
        required: true
    },
    started_at: {
        type: Date,
        default: Date.now
    },
    completed_at: {
        type: Date
    },
    scan_status: {
        type: String,
        enum: ['pending', 'running', 'completed', 'failed'],
        default: 'pending'
    },
    total_findings: {
        type: Number,
        default: 0
    },
    severity_summary: {
        Critical: { type: Number, default: 0 },
        High: { type: Number, default: 0 },
        Medium: { type: Number, default: 0 },
        Low: { type: Number, default: 0 }
    },
    scan_version: {
        type: String,
        default: '1.0.0'
    }
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const ScanResult = mongoose.model('ScanResult', scanResultSchema);

module.exports = ScanResult;
