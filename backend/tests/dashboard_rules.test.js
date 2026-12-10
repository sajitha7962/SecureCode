const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const User = require('../models/user.model');

const createAdminToken = async () => {
    const hash = await bcrypt.hash('admin123', 10);
    await User.create({
        name: 'Rule Admin',
        email: 'ruleadmin@example.com',
        password: hash,
        role: 'admin',
        is_active: true
    });
    const login = await request(app).post('/api/auth/login').send({
        email: 'ruleadmin@example.com',
        password: 'admin123'
    });
    return login.body.token;
};

describe('Admin Scan Rules and Dashboard APIs', () => {
    it('allows admin to list, create, and toggle scan rules while validating regex', async () => {
        const adminToken = await createAdminToken();

        const listRes = await request(app)
            .get('/api/admin/scan-rules')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(listRes.statusCode).toBe(200);
        expect(listRes.body.rules.length).toBeGreaterThanOrEqual(10);

        const badRegex = await request(app)
            .post('/api/admin/scan-rules')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                rule_code: 'SEC-BAD-01',
                rule_name: 'Broken Regex',
                language: 'javascript',
                category: 'Test',
                pattern: '[unclosed(',
                severity: 'Low',
                description: 'Test',
                remediation: 'Fix'
            });
        expect(badRegex.statusCode).toBe(400);

        const createRes = await request(app)
            .post('/api/admin/scan-rules')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({
                rule_code: 'SEC-JS-999',
                rule_name: 'Console Debug Secret',
                language: 'javascript',
                category: 'Information Exposure',
                pattern: 'console\\.log\\(.*password',
                severity: 'Low',
                description: 'Avoid logging passwords',
                remediation: 'Remove sensitive console logs'
            });
        expect(createRes.statusCode).toBe(201);
        const ruleId = createRes.body.rule._id;

        const toggleRes = await request(app)
            .patch(`/api/admin/scan-rules/${ruleId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ is_enabled: false });
        expect(toggleRes.statusCode).toBe(200);
        expect(toggleRes.body.rule.is_enabled).toBe(false);
    });

    it('returns scoped dashboard summary counts and recent findings', async () => {
        const devReg = await request(app).post('/api/auth/register').send({
            name: 'Dash Dev',
            email: 'dash@example.com',
            password: 'password123'
        });
        const token = devReg.body.token;

        const projRes = await request(app)
            .post('/api/projects')
            .set('Authorization', `Bearer ${token}`)
            .send({ project_name: 'Dash Project', language: 'javascript' });
        const projectId = projRes.body.project._id;

        const subRes = await request(app)
            .post(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`)
            .attach('file', Buffer.from('eval("x");\n', 'utf8'), 'index.js');

        await request(app)
            .post(`/api/submissions/${subRes.body.submission._id}/scans`)
            .set('Authorization', `Bearer ${token}`);

        const dashRes = await request(app)
            .get('/api/dashboard')
            .set('Authorization', `Bearer ${token}`);

        expect(dashRes.statusCode).toBe(200);
        expect(dashRes.body.projectCount).toBe(1);
        expect(dashRes.body.scanCount).toBe(1);
        expect(dashRes.body.severitySummary.High).toBeGreaterThanOrEqual(1);
        expect(dashRes.body.recentScans.length).toBe(1);
    });
});
