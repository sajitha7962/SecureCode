const mongoose = require('mongoose');
const { SEVERITY_LEVELS } = require('../utils/constants');

const scanRuleSchema = new mongoose.Schema({
    rule_code: {
        type: String,
        required: true,
        unique: true,
        uppercase: true,
        trim: true
    },
    rule_name: {
        type: String,
        required: true,
        trim: true
    },
    language: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        trim: true
    },
    pattern: {
        type: String,
        required: true
    },
    severity: {
        type: String,
        enum: SEVERITY_LEVELS,
        default: 'Medium'
    },
    description: {
        type: String,
        required: true
    },
    remediation: {
        type: String,
        required: true
    },
    is_enabled: {
        type: Boolean,
        default: true
    }
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const ScanRule = mongoose.model('ScanRule', scanRuleSchema);

module.exports = ScanRule;
