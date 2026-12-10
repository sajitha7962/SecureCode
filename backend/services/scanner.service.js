const fs = require('fs');
const { SUBMISSIONS_DIR } = require('../utils/constants');
const { resolveSafePath } = require('../utils/pathSafety');

const scanSourceText = ({ content, fileName, language, rules }) => {
    const findings = [];
    const lines = content.split(/\r?\n/);

    const applicableRules = rules.filter((rule) => {
        if (!rule.is_enabled) return false;
        return rule.language === 'all' || rule.language === language;
    });

    for (let i = 0; i < lines.length; i += 1) {
        const lineText = lines[i];
        if (!lineText.trim()) continue;

        for (const rule of applicableRules) {
            let regex;
            try {
                regex = new RegExp(rule.pattern, 'i');
            } catch (regexErr) {
                continue;
            }

            if (regex.test(lineText)) {
                const excerpt = lineText.trim().slice(0, 200);
                findings.push({
                    rule_id: rule._id,
                    title: rule.rule_name,
                    category: rule.category,
                    severity: rule.severity,
                    file_name: fileName,
                    line_number: i + 1,
                    code_excerpt: excerpt,
                    description: rule.description,
                    remediation: rule.remediation,
                    status: 'Open'
                });
            }
        }
    }

    return findings;
};

const runStaticScanForSubmission = async (submission, rules) => {
    const filesToScan = Array.isArray(submission.extracted_files) && submission.extracted_files.length > 0
        ? submission.extracted_files
        : [{
            file_name: submission.file_name,
            file_path: submission.file_path,
            language: submission.language
        }];

    const allFindings = [];
    const severitySummary = { Critical: 0, High: 0, Medium: 0, Low: 0 };

    for (const file of filesToScan) {
        const diskPath = resolveSafePath(SUBMISSIONS_DIR, file.file_path);
        const content = await fs.promises.readFile(diskPath, 'utf8');

        const fileFindings = scanSourceText({
            content,
            fileName: file.file_name,
            language: file.language,
            rules
        });

        for (const finding of fileFindings) {
            if (severitySummary[finding.severity] !== undefined) {
                severitySummary[finding.severity] += 1;
            }
            allFindings.push(finding);
        }
    }

    return {
        findings: allFindings,
        severitySummary
    };
};

module.exports = {
    scanSourceText,
    runStaticScanForSubmission
};
