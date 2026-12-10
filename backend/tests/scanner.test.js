const request = require('supertest');
const AdmZip = require('adm-zip');
const app = require('../app');
const { scanSourceText } = require('../services/scanner.service');
const { DEFAULT_SCAN_RULES } = require('../utils/defaultRules');

describe('Static Scanner Engine and Scan APIs', () => {
    it('detects hardcoded secrets, eval, shell execution, and unsafe queries without executing code', () => {
        const rulesWithIds = DEFAULT_SCAN_RULES.map((rule, idx) => ({
            ...rule,
            _id: `rule_${idx}`,
            is_enabled: true
        }));

        const sampleJs = [
            'const api_key = "super-secret-value";',
            'const data = eval(req.body.input);',
            'const { exec } = require("child_process");',
            'db.query("SELECT * FROM users WHERE name = " + username);'
        ].join('\n');

        const findings = scanSourceText({
            content: sampleJs,
            fileName: 'src/auth.js',
            language: 'javascript',
            rules: rulesWithIds
        });

        expect(findings.length).toBeGreaterThanOrEqual(4);
        expect(findings[0].file_name).toBe('src/auth.js');
        expect(findings[0].line_number).toBe(1);
    });

    it('scans nested files from a .zip submission, filters vulnerabilities, and generates a report', async () => {
        const regRes = await request(app).post('/api/auth/register').send({
            name: 'Scan Tester',
            email: 'scanner@example.com',
            password: 'password123'
        });
        const token = regRes.body.token;

        const projRes = await request(app)
            .post('/api/projects')
            .set('Authorization', `Bearer ${token}`)
            .send({ project_name: 'Multi-Folder App', language: 'javascript' });
        const projectId = projRes.body.project._id;

        const zip = new AdmZip();
        zip.addFile('src/controllers/auth.js', Buffer.from('const jwt_secret = "hardcoded_1234";\neval("1+1");\n'));
        zip.addFile('scripts/deploy.py', Buffer.from('import os\nos.system("ls -la")\n'));

        const subRes = await request(app)
            .post(`/api/projects/${projectId}/submissions`)
            .set('Authorization', `Bearer ${token}`)
            .attach('file', zip.toBuffer(), 'app.zip');
        expect(subRes.statusCode).toBe(201);
        const submissionId = subRes.body.submission._id;

        const scanRes = await request(app)
            .post(`/api/submissions/${submissionId}/scans`)
            .set('Authorization', `Bearer ${token}`);
        expect(scanRes.statusCode).toBe(201);
        expect(scanRes.body.scan.scan_status).toBe('completed');
        expect(scanRes.body.scan.total_findings).toBeGreaterThanOrEqual(3);
        expect(scanRes.body.disclaimer).toMatch(/potential findings/i);

        const scanId = scanRes.body.scan._id;

        const vulnRes = await request(app)
            .get(`/api/scans/${scanId}/vulnerabilities?severity=Critical&page=1&limit=10`)
            .set('Authorization', `Bearer ${token}`);
        expect(vulnRes.statusCode).toBe(200);
        expect(vulnRes.body.vulnerabilities.length).toBeGreaterThanOrEqual(2);

        const reportRes = await request(app)
            .post(`/api/scans/${scanId}/reports`)
            .set('Authorization', `Bearer ${token}`)
            .send({ report_format: 'pdf', report_title: 'Integration Scan Report' });
        expect(reportRes.statusCode).toBe(201);
        expect(reportRes.body.report.report_format).toBe('pdf');
    });
});
