const request = require('supertest');
const AdmZip = require('adm-zip');
const app = require('../app');

const setupOwnerAndProject = async () => {
    const regRes = await request(app).post('/api/auth/register').send({
        name: 'Upload Owner',
        email: 'upload@example.com',
        password: 'password123'
    });
    const token = regRes.body.token;

    const projRes = await request(app)
        .post('/api/projects')
        .set('Authorization', `Bearer ${token}`)
        .send({ project_name: 'Upload Test App', language: 'javascript' });

    return { token, projectId: projRes.body.project._id };
};

describe('Source Code Upload APIs', () => {
    it('uploads a supported .js source file and lists submissions', async () => {
        const { token, projectId } = await setupOwnerAndProject();

        const uploadRes = await request(app)
            .post(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`)
            .attach('file', Buffer.from('const key = "12345";\n', 'utf8'), 'app.js');

        expect(uploadRes.statusCode).toBe(201);
        expect(uploadRes.body.submission.file_name).toBe('app.js');
        expect(uploadRes.body.submission.language).toBe('javascript');
        expect(uploadRes.body.submission.extracted_files).toHaveLength(1);

        const listRes = await request(app)
            .get(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`);
        expect(listRes.statusCode).toBe(200);
        expect(listRes.body.total).toBe(1);
    });

    it('rejects unsupported file extensions such as .exe', async () => {
        const { token, projectId } = await setupOwnerAndProject();

        const res = await request(app)
            .post(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`)
            .attach('file', Buffer.from('MZ...', 'utf8'), 'malware.exe');

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/Unsupported file type/i);
    });

    it('extracts valid nested source files from a .zip while skipping node_modules', async () => {
        const { token, projectId } = await setupOwnerAndProject();

        const zip = new AdmZip();
        zip.addFile('src/index.js', Buffer.from('console.log("ok");'));
        zip.addFile('src/utils/helper.py', Buffer.from('print("hi")'));
        zip.addFile('node_modules/pkg/index.js', Buffer.from('eval("ignored")'));

        const res = await request(app)
            .post(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`)
            .attach('file', zip.toBuffer(), 'project.zip');

        expect(res.statusCode).toBe(201);
        expect(res.body.submission.is_archive).toBe(true);
        expect(res.body.submission.language).toBe('mixed');
        expect(res.body.submission.extracted_files).toHaveLength(2);
    });

    it('rejects a .zip archive containing path traversal entries', async () => {
        const { token, projectId } = await setupOwnerAndProject();

        const zip = new AdmZip();
        zip.addFile('xx/outside.js', Buffer.from('console.log("bad");'));
        const rawBuf = zip.toBuffer();
        const patchedBuf = Buffer.from(
            rawBuf.toString('latin1').replace(/xx\/outside\.js/g, '../outside.js'),
            'latin1'
        );

        const res = await request(app)
            .post(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`)
            .attach('file', patchedBuf, 'traversal.zip');

        expect(res.statusCode).toBe(400);
        expect(res.body.message).toMatch(/path traversal/i);
    });
});
