const request = require('supertest');
const app = require('../app');

describe('Health Check API', () => {
    it('GET /api/health returns 200 ok', async () => {
        const res = await request(app).get('/api/health');
        expect(res.statusCode).toBe(200);
        expect(res.body.status).toBe('ok');
    });

    it('GET /api/unknown-route returns 404', async () => {
        const res = await request(app).get('/api/unknown-route');
        expect(res.statusCode).toBe(404);
        expect(res.body.message).toBe('Route not found');
    });
});
