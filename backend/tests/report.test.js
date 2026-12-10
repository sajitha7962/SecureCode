const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const SecurityReport = require('../models/securityReport.model');
const { REPORTS_DIR } = require('../utils/constants');
const { ensureDirExists, resolveSafePath } = require('../utils/pathSafety');
const { generateCsvReport, generatePdfReport } = require('../services/report.service');

describe('Security Report Service and Download APIs', () => {
    it('generates CSV and PDF files and enforces project authorization on download', async () => {
        const ownerReg = await request(app).post('/api/auth/register').send({
            name: 'Report Owner',
            email: 'repowner@example.com',
            password: 'password123'
        });
        const otherReg = await request(app).post('/api/auth/register').send({
            name: 'Outsider',
            email: 'outsider@example.com',
            password: 'password123'
        });

        const projRes = await request(app)
            .post('/api/projects')
            .set('Authorization', `Bearer ${ownerReg.body.token}`)
            .send({ project_name: 'Report App', language: 'javascript' });
        const project = projRes.body.project;

        ensureDirExists(REPORTS_DIR);
        const csvName = `test_${crypto.randomUUID()}.csv`;
        const pdfName = `test_${crypto.randomUUID()}.pdf`;
        const csvPath = resolveSafePath(REPORTS_DIR, csvName);
        const pdfPath = resolveSafePath(REPORTS_DIR, pdfName);

        const fakeScan = { _id: new mongoose.Types.ObjectId(), scan_status: 'completed' };
        const fakeVulns = [{
            severity: 'High',
            status: 'Open',
            title: 'Unsafe eval usage',
            file_name: 'app.js',
            line_number: 4,
            code_excerpt: 'eval(userInput)',
            description: 'Dynamic code execution',
            remediation: 'Avoid eval()'
        }];

        await generateCsvReport({
            filePath: csvPath,
            project,
            scan: fakeScan,
            vulnerabilities: fakeVulns,
            reportTitle: 'Sprint 1 CSV'
        });
        await generatePdfReport({
            filePath: pdfPath,
            project,
            scan: fakeScan,
            vulnerabilities: fakeVulns,
            reportTitle: 'Sprint 1 PDF'
        });

        expect(fs.existsSync(csvPath)).toBe(true);
        expect(fs.existsSync(pdfPath)).toBe(true);

        const csvReport = await SecurityReport.create({
            project_id: project._id,
            scan_id: fakeScan._id,
            generated_by: ownerReg.body.user._id,
            report_title: 'Sprint 1 CSV',
            report_format: 'csv',
            file_url: csvName
        });

        const listRes = await request(app)
            .get('/api/reports')
            .set('Authorization', `Bearer ${ownerReg.body.token}`);
        expect(listRes.statusCode).toBe(200);
        expect(listRes.body.total).toBe(1);

        const deniedRes = await request(app)
            .get(`/api/reports/${csvReport._id}/download`)
            .set('Authorization', `Bearer ${otherReg.body.token}`);
        expect(deniedRes.statusCode).toBe(403);

        const downloadRes = await request(app)
            .get(`/api/reports/${csvReport._id}/download`)
            .set('Authorization', `Bearer ${ownerReg.body.token}`);
        expect(downloadRes.statusCode).toBe(200);
        expect(downloadRes.text).toContain('Unsafe eval usage');

        if (fs.existsSync(csvPath)) fs.unlinkSync(csvPath);
        if (fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath);
    });
});
