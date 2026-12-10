const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');

const { apiLimiter } = require('./middlewares/rateLimit.middleware');
const { notFoundHandler, errorHandler } = require('./middlewares/error.middleware');
const { ensureDirExists } = require('./utils/pathSafety');
const { AVATARS_DIR, SUBMISSIONS_DIR, REPORTS_DIR } = require('./utils/constants');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const adminRoutes = require('./routes/admin.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const projectRoutes = require('./routes/project.routes');
const reportRoutes = require('./routes/report.routes');
const scanRoutes = require('./routes/scan.routes');
const vulnerabilityRoutes = require('./routes/vulnerability.routes');

ensureDirExists(AVATARS_DIR);
ensureDirExists(SUBMISSIONS_DIR);
ensureDirExists(REPORTS_DIR);

const app = express();
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
    },
    credentials: true
}));

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/api', apiLimiter);

app.get('/', (req, res) => {
    res.status(200).json({ message: 'SecureCode API is running' });
});

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'securecode-backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/vulnerabilities', vulnerabilityRoutes);
app.use('/api', scanRoutes);
app.use('/api', reportRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
