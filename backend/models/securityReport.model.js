const mongoose = require('mongoose');
const { REPORT_FORMATS } = require('../utils/constants');

const securityReportSchema = new mongoose.Schema({
    project_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Project',
        required: true
    },
    scan_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ScanResult',
        required: true
    },
    generated_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    report_title: {
        type: String,
        required: true,
        trim: true
    },
    report_format: {
        type: String,
        enum: REPORT_FORMATS,
        default: 'pdf'
    },
    file_url: {
        type: String,
        required: true
    },
    generated_at: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false
});

const SecurityReport = mongoose.model('SecurityReport', securityReportSchema);

module.exports = SecurityReport;
