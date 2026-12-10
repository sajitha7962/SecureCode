const dotenv = require('dotenv');
dotenv.config();

const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/user.model');
const UserProfile = require('../models/userProfile.model');
const { ensureDefaultRules } = require('./defaultRules');
const { ROLES } = require('./constants');

const seedDatabase = async () => {
    await connectDB();

    const defaultUsers = [
        {
            name: 'Admin User',
            email: 'admin@securecode.dev',
            password: 'Admin@1234',
            role: ROLES.ADMIN,
            designation: 'Platform Administrator'
        },
        {
            name: 'Security Analyst',
            email: 'analyst@securecode.dev',
            password: 'Analyst@1234',
            role: ROLES.ANALYST,
            designation: 'Application Security Analyst'
        },
        {
            name: 'Developer User',
            email: 'developer@securecode.dev',
            password: 'Developer@1234',
            role: ROLES.DEVELOPER,
            designation: 'Software Developer'
        }
    ];

    for (const item of defaultUsers) {
        const existing = await User.findOne({ email: item.email });
        if (!existing) {
            const hashedPassword = await bcrypt.hash(item.password, 10);
            const user = await User.create({
                name: item.name,
                email: item.email,
                password: hashedPassword,
                role: item.role,
                is_active: true
            });
            await UserProfile.create({
                user_id: user._id,
                organization: 'SecureCode Team',
                designation: item.designation
            });
            console.log(`Seeded ${item.role}: ${item.email}`);
        }
    }

    await ensureDefaultRules();
    console.log('Default scan rules ensured.');
    await mongoose.connection.close();
};

seedDatabase().catch((err) => {
    console.error('Seed error:', err.message);
    process.exit(1);
});
