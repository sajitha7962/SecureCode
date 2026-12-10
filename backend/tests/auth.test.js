const request = require('supertest');
const app = require('../app');
const User = require('../models/user.model');

describe('Authentication and User Profile APIs', () => {
    it('registers a developer user with bcrypt password hashing and ignores role tampering', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Dev One',
                email: 'dev1@example.com',
                password: 'password123',
                role: 'admin'
            });

        expect(res.statusCode).toBe(201);
        expect(res.body.token).toBeDefined();
        expect(res.body.user.role).toBe('developer');

        const saved = await User.findOne({ email: 'dev1@example.com' });
        expect(saved.password).not.toBe('password123');
    });

    it('rejects duplicate email registration', async () => {
        await request(app).post('/api/auth/register').send({
            name: 'Dev One',
            email: 'dup@example.com',
            password: 'password123'
        });

        const res = await request(app).post('/api/auth/register').send({
            name: 'Dev Two',
            email: 'dup@example.com',
            password: 'password123'
        });

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/already exists/i);
    });

    it('logs in a valid user and rejects wrong password', async () => {
        await request(app).post('/api/auth/register').send({
            name: 'Login User',
            email: 'login@example.com',
            password: 'secret123'
        });

        const badRes = await request(app).post('/api/auth/login').send({
            email: 'login@example.com',
            password: 'wrongpassword'
        });
        expect(badRes.statusCode).toBe(401);

        const goodRes = await request(app).post('/api/auth/login').send({
            email: 'login@example.com',
            password: 'secret123'
        });
        expect(goodRes.statusCode).toBe(200);
        expect(goodRes.body.token).toBeDefined();
    });

    it('blocks profile access without token and allows viewing/updating profile when authenticated', async () => {
        const unauthRes = await request(app).get('/api/users/profile');
        expect(unauthRes.statusCode).toBe(401);

        const regRes = await request(app).post('/api/auth/register').send({
            name: 'Profile User',
            email: 'profile@example.com',
            password: 'password123'
        });

        const token = regRes.body.token;

        const updateRes = await request(app)
            .put('/api/users/profile')
            .set('Authorization', `Bearer ${token}`)
            .send({
                name: 'Profile Updated',
                organization: 'SecureLab',
                designation: 'Security Engineer',
                phone: '9999999999'
            });

        expect(updateRes.statusCode).toBe(200);
        expect(updateRes.body.user.name).toBe('Profile Updated');
        expect(updateRes.body.profile.organization).toBe('SecureLab');

        const getRes = await request(app)
            .get('/api/users/profile')
            .set('Authorization', `Bearer ${token}`);

        expect(getRes.statusCode).toBe(200);
        expect(getRes.body.profile.designation).toBe('Security Engineer');
    });
});
