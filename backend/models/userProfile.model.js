const mongoose = require('mongoose');

const userProfileSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    profile_image: {
        type: String,
        default: ''
    },
    phone: {
        type: String,
        default: '',
        trim: true,
        maxlength: 30
    },
    organization: {
        type: String,
        default: '',
        trim: true,
        maxlength: 120
    },
    designation: {
        type: String,
        default: '',
        trim: true,
        maxlength: 100
    }
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

const UserProfile = mongoose.model('UserProfile', userProfileSchema);

module.exports = UserProfile;
