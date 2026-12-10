const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const UserProfile = require('../models/userProfile.model');
const { ROLES } = require('../utils/constants');
const { cleanString, isValidEmail } = require('../utils/validation');

const getCookieOptions = () => {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,
        sameSite: isProd ? 'none' : 'lax',
        secure: isProd
    };
};

const signToken = (user) => {
    return jwt.sign(
        { id: user._id.toString(), role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
};

// POST /api/auth/register
const register = async (req, res) => {
    try {
        const name = cleanString(req.body.name);
        const email = cleanString(req.body.email).toLowerCase();
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email, and password are required' });
        }

        if (name.length < 2 || name.length > 80) {
            return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
        }

        if (!isValidEmail(email)) {
            return res.status(400).json({ message: 'Please provide a valid email address' });
        }

        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: 'User already exists with this email' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Public registration always assigns the developer role
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            role: ROLES.DEVELOPER,
            is_active: true
        });

        await UserProfile.create({ user_id: user._id });

        const token = signToken(user);

        res.cookie('token', token, {
            ...getCookieOptions(),
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(201).json({
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                is_active: user.is_active,
                created_at: user.created_at
            },
            token
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error registering user' });
    }
};

// POST /api/auth/login
const login = async (req, res) => {
    try {
        const email = cleanString(req.body.email).toLowerCase();
        const password = typeof req.body.password === 'string' ? req.body.password : '';

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        if (!user.is_active) {
            return res.status(403).json({ message: 'Account is deactivated. Contact an administrator.' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = signToken(user);

        res.cookie('token', token, {
            ...getCookieOptions(),
            maxAge: 7 * 24 * 60 * 60 * 1000
        });

        return res.status(200).json({
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                is_active: user.is_active,
                created_at: user.created_at
            },
            token
        });
    } catch (err) {
        return res.status(500).json({ message: 'Error logging in' });
    }
};

// POST /api/auth/logout
const logout = async (req, res) => {
    try {
        res.clearCookie('token', getCookieOptions());
        return res.status(200).json({ message: 'Logged out successfully' });
    } catch (err) {
        return res.status(500).json({ message: 'Error logging out' });
    }
};

// GET /api/auth/me
const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select('-password');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        return res.status(200).json({ user });
    } catch (err) {
        return res.status(500).json({ message: 'Error fetching current user' });
    }
};

module.exports = {
    register,
    login,
    logout,
    getMe
};
