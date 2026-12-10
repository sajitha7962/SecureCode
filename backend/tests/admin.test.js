const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const User = require('../models/user.model');

const createAdminAndGetToken = async () => {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await User.create({
        name: 'Admin User',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'admin',
        is_active: true
    });

    const loginRes = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'admin123'
    });
    return loginRes.body.token;
};

describe('Admin User Management & RBAC APIs', () => {
    it('forbids developer from accessing admin endpoints', async () => {
        const regRes = await request(app).post('/api/auth/register').send({
            name: 'Normal Dev',
            email: 'normal@example.com',
            password: 'password123'
        });

        const res = await request(app)
            .get('/api/admin/users')
            .set('Authorization', `Bearer ${regRes.body.token}`);

        expect(res.statusCode).toBe(403);
    });

    it('allows admin to list users, update role, and deactivate an account', async () => {
        const adminToken = await createAdminAndGetToken();

        const devRes = await request(app).post('/api/auth/register').send({
            name: 'Target User',
            email: 'target@example.com',
            password: 'password123'
        });
        const targetId = devRes.body.user._id;
        const targetToken = devRes.body.token;

        const listRes = await request(app)
            .get('/api/admin/users')
            .set('Authorization', `Bearer ${adminToken}`);
        expect(listRes.statusCode).toBe(200);
        expect(listRes.body.total).toBe(2);

        const patchRes = await request(app)
            .patch(`/api/admin/users/${targetId}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ role: 'analyst', is_active: false });

        expect(patchRes.statusCode).toBe(200);
        expect(patchRes.body.user.role).toBe('analyst');
        expect(patchRes.body.user.is_active).toBe(false);

        const blockedRes = await request(app)
            .get('/api/users/profile')
            .set('Authorization', `Bearer ${targetToken}`);
        expect(blockedRes.statusCode).toBe(403);
    });
});
