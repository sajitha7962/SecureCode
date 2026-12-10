const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../app');
const User = require('../models/user.model');

const registerDev = async (email, name = 'Dev User') => {
    const res = await request(app).post('/api/auth/register').send({
        name,
        email,
        password: 'password123'
    });
    return { token: res.body.token, user: res.body.user };
};

const createAnalyst = async (email) => {
    const password = await bcrypt.hash('password123', 10);
    const analyst = await User.create({
        name: 'Analyst User',
        email,
        password,
        role: 'analyst',
        is_active: true
    });
    const loginRes = await request(app).post('/api/auth/login').send({
        email,
        password: 'password123'
    });
    return { token: loginRes.body.token, user: analyst };
};

describe('Project Management APIs', () => {
    it('allows developer to create, list, update, and delete own project while blocking other developers', async () => {
        const owner = await registerDev('owner@example.com', 'Owner');
        const otherDev = await registerDev('other@example.com', 'Other');

        const createRes = await request(app)
            .post('/api/projects')
            .set('Authorization', `Bearer ${owner.token}`)
            .send({
                project_name: 'Payment Gateway',
                description: 'Handles checkout APIs',
                language: 'javascript'
            });

        expect(createRes.statusCode).toBe(201);
        const projectId = createRes.body.project._id;

        const otherGet = await request(app)
            .get(`/api/projects/${projectId}`)
            .set('Authorization', `Bearer ${otherDev.token}`);
        expect(otherGet.statusCode).toBe(403);

        const updateRes = await request(app)
            .put(`/api/projects/${projectId}`)
            .set('Authorization', `Bearer ${owner.token}`)
            .send({ status: 'completed' });
        expect(updateRes.statusCode).toBe(200);
        expect(updateRes.body.project.status).toBe('completed');

        const deleteRes = await request(app)
            .delete(`/api/projects/${projectId}`)
            .set('Authorization', `Bearer ${owner.token}`);
        expect(deleteRes.statusCode).toBe(200);
    });

    it('allows assigned security analyst to view project details', async () => {
        const owner = await registerDev('owner2@example.com', 'Owner Two');
        const analyst = await createAnalyst('analyst@example.com');

        const createRes = await request(app)
            .post('/api/projects')
            .set('Authorization', `Bearer ${owner.token}`)
            .send({
                project_name: 'Auth Service',
                language: 'python',
                assigned_analysts: [analyst.user._id.toString()]
            });

        expect(createRes.statusCode).toBe(201);
        const projectId = createRes.body.project._id;

        const analystGet = await request(app)
            .get(`/api/projects/${projectId}`)
            .set('Authorization', `Bearer ${analyst.token}`);
        expect(analystGet.statusCode).toBe(200);
        expect(analystGet.body.project.project_name).toBe('Auth Service');
    });
});
