const fs = require('fs');
const PDFDocument = require('pdfkit');

const escapeCsvCell = (value) => {
    let text = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@]/.test(text)) {
        text = `'${text}`;
    }
    if (text.includes('"') || text.includes(',') || text.includes('\n') || text.includes('\r')) {
        return `"${text.replace(/"/g, '""')}"`;
    }
    return text;
};

const getSeverityCounts = (vulnerabilities) => {
    const counts = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    for (const vuln of vulnerabilities) {
        if (counts[vuln.severity] !== undefined) {
            counts[vuln.severity] += 1;
        }
    }
    return counts;
};

const generateCsvReport = async ({ filePath, project, scan, vulnerabilities, reportTitle }) => {
    const headers = [
        'Report Title',
        'Project',
        'Scan ID',
        'Severity',
        'Status',
        'Title',
        'File',
        'Line Number',
        'Description',
        'Remediation'
    ];

    const rows = [headers.map(escapeCsvCell).join(',')];

    for (const vuln of vulnerabilities) {
        rows.push([
            reportTitle,
            project.project_name,
            scan._id.toString(),
            vuln.severity,
            vuln.status,
            vuln.title,
            vuln.file_name,
            vuln.line_number,
            vuln.description,
            vuln.remediation
        ].map(escapeCsvCell).join(','));
    }

    if (vulnerabilities.length === 0) {
        rows.push([
            reportTitle,
            project.project_name,
            scan._id.toString(),
            'None',
            'N/A',
            'No matching pattern findings detected',
            '-',
            '-',
            'Automated checks indicate no pattern matches; manual review is still recommended.',
            '-'
        ].map(escapeCsvCell).join(','));
    }

    await fs.promises.writeFile(filePath, rows.join('\n'), 'utf8');
};

const generatePdfReport = ({ filePath, project, scan, vulnerabilities, reportTitle }) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 45 });
        const stream = fs.createWriteStream(filePath);

        stream.on('finish', resolve);
        stream.on('error', reject);
        doc.on('error', reject);

        doc.pipe(stream);

        const counts = getSeverityCounts(vulnerabilities);

        doc.fontSize(20).text('SecureCode Security Report', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Report Title: ${reportTitle}`);
        doc.text(`Project: ${project.project_name}`);
        doc.text(`Scan ID: ${scan._id.toString()}`);
        doc.text(`Scan Status: ${scan.scan_status}`);
        doc.text(`Generated At: ${new Date().toISOString()}`);
        doc.moveDown(0.5);

        doc.fontSize(10).fillColor('#555555').text(
            'Note: Automated static text-pattern matches are potential findings and may contain false positives or false negatives. This report is not a guarantee that the code is completely secure.'
        );
        doc.fillColor('#000000').moveDown(0.8);

        doc.fontSize(13).text('Severity Summary');
        doc.fontSize(11).text(
            `Total Findings: ${vulnerabilities.length} | Critical: ${counts.Critical} | High: ${counts.High} | Medium: ${counts.Medium} | Low: ${counts.Low}`
        );
        doc.moveDown(1);

        doc.fontSize(13).text('Detailed Potential Findings');
        doc.moveDown(0.4);

        if (vulnerabilities.length === 0) {
            doc.fontSize(11).text('No static rule pattern matches were found in this scan.');
        } else {
            vulnerabilities.forEach((vuln, idx) => {
                doc.fontSize(11).text(
                    `${idx + 1}. [${vuln.severity}] ${vuln.title} (${vuln.status})`
                );
                doc.fontSize(10).text(`   File: ${vuln.file_name} (Line ${vuln.line_number})`);
                if (vuln.code_excerpt) {
                    doc.text(`   Excerpt: ${vuln.code_excerpt}`);
                }
                doc.text(`   Description: ${vuln.description}`);
                doc.text(`   Remediation: ${vuln.remediation}`);
                doc.moveDown(0.6);
            });
        }

        doc.end();
    });
};

module.exports = {
    generateCsvReport,
    generatePdfReport,
    getSeverityCounts
};
