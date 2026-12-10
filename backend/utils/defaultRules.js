const ScanRule = require('../models/scanRule.model');

const DEFAULT_SCAN_RULES = [
    {
        rule_code: 'SEC-ALL-001',
        rule_name: 'Hardcoded Secret or Credential',
        language: 'all',
        category: 'Hardcoded Credentials',
        pattern: '(password|passwd|secret|api_key|apikey|token|jwt_secret)\\s*[:=]\\s*[\'"][^\'"]{4,}[\'"]',
        severity: 'Critical',
        description: 'Potential hardcoded password, API key, or secret token detected directly in source code.',
        remediation: 'Move sensitive secrets and credentials into environment variables or a secure secret manager.'
    },
    {
        rule_code: 'SEC-JS-001',
        rule_name: 'Unsafe Dynamic Code Execution (JS)',
        language: 'javascript',
        category: 'Unsafe Code Execution',
        pattern: '\\b(eval|Function)\\s*\\(|new\\s+Function\\s*\\(',
        severity: 'High',
        description: 'Use of eval() or new Function() can execute untrusted strings as JavaScript code.',
        remediation: 'Replace eval() and dynamic Function constructors with safe JSON parsing or structured logic.'
    },
    {
        rule_code: 'SEC-TS-001',
        rule_name: 'Unsafe Dynamic Code Execution (TS)',
        language: 'typescript',
        category: 'Unsafe Code Execution',
        pattern: '\\b(eval|Function)\\s*\\(|new\\s+Function\\s*\\(',
        severity: 'High',
        description: 'Use of eval() or new Function() can execute untrusted input as TypeScript/JavaScript.',
        remediation: 'Avoid eval() and use safe typed parsers or explicit dispatch maps instead.'
    },
    {
        rule_code: 'SEC-JS-002',
        rule_name: 'Risky Shell Command Execution (JS)',
        language: 'javascript',
        category: 'Command Injection',
        pattern: '(child_process\\.(exec|execSync)|require\\([\'"]child_process[\'"]\\))',
        severity: 'Critical',
        description: 'Direct shell command execution using child_process.exec can allow command injection if input reaches the shell.',
        remediation: 'Prefer execFile/spawn with an argument array and shell: false, and strictly validate all inputs.'
    },
    {
        rule_code: 'SEC-JS-003',
        rule_name: 'Unsafe Database Query Construction (JS)',
        language: 'javascript',
        category: 'Unsafe Query',
        pattern: '(\\$where\\s*:|\\.(query|execute)\\s*\\(.*(\\+\\s*[a-zA-Z_]|\\$\\{))',
        severity: 'High',
        description: 'Potential SQL string concatenation or MongoDB $where operator detected.',
        remediation: 'Use parameterized queries, prepared statements, or Mongoose query builders without $where.'
    },
    {
        rule_code: 'SEC-JS-004',
        rule_name: 'Potential DOM XSS Sink (JS)',
        language: 'javascript',
        category: 'Unsafe Code Execution',
        pattern: '(dangerouslySetInnerHTML|\\.innerHTML\\s*=)',
        severity: 'Medium',
        description: 'Writing raw HTML into innerHTML or dangerouslySetInnerHTML may expose the app to XSS.',
        remediation: 'Render plain text safely or sanitize HTML content with a trusted sanitizer before rendering.'
    },
    {
        rule_code: 'SEC-PY-001',
        rule_name: 'Unsafe Dynamic Code Execution (Python)',
        language: 'python',
        category: 'Unsafe Code Execution',
        pattern: '\\b(eval|exec)\\s*\\(',
        severity: 'High',
        description: 'Python eval() or exec() executes arbitrary string expressions or code.',
        remediation: 'Use ast.literal_eval() for safe data parsing or avoid dynamic code evaluation.'
    },
    {
        rule_code: 'SEC-PY-002',
        rule_name: 'Risky Shell Command Execution (Python)',
        language: 'python',
        category: 'Command Injection',
        pattern: '(os\\.system\\s*\\(|subprocess\\.(run|Popen|call)\\s*\\([^)]*shell\\s*=\\s*True)',
        severity: 'Critical',
        description: 'Executing system commands through a shell (os.system or shell=True) risks OS command injection.',
        remediation: 'Use subprocess.run([...], shell=False) with a list of validated arguments.'
    },
    {
        rule_code: 'SEC-PY-003',
        rule_name: 'Insecure Deserialization (Python)',
        language: 'python',
        category: 'Insecure Deserialization',
        pattern: '(pickle\\.loads?\\s*\\(|yaml\\.load\\s*\\()',
        severity: 'High',
        description: 'Deserializing untrusted data with pickle or unsafe yaml.load can execute arbitrary code.',
        remediation: 'Use JSON or yaml.safe_load() instead of pickle or raw yaml.load().'
    },
    {
        rule_code: 'SEC-JAVA-001',
        rule_name: 'Risky Shell Command Execution (Java)',
        language: 'java',
        category: 'Command Injection',
        pattern: 'Runtime\\.getRuntime\\(\\)\\.exec\\s*\\(',
        severity: 'Critical',
        description: 'Runtime.exec() may allow command injection when arguments are built from external input.',
        remediation: 'Use ProcessBuilder with explicit argument arrays and strict input allowlisting.'
    },
    {
        rule_code: 'SEC-JAVA-002',
        rule_name: 'Insecure Deserialization (Java)',
        language: 'java',
        category: 'Insecure Deserialization',
        pattern: 'new\\s+ObjectInputStream\\s*\\(',
        severity: 'High',
        description: 'Java ObjectInputStream deserialization of untrusted streams can trigger gadget-chain RCE.',
        remediation: 'Prefer JSON/Protocol Buffers or apply strict ObjectInputFilter allowlists.'
    },
    {
        rule_code: 'SEC-PHP-001',
        rule_name: 'Risky Shell Command Execution (PHP)',
        language: 'php',
        category: 'Command Injection',
        pattern: '\\b(shell_exec|exec|system|passthru)\\s*\\(',
        severity: 'Critical',
        description: 'PHP OS command execution functions pose severe command injection risks.',
        remediation: 'Avoid shell execution or validate inputs strictly and escape with escapeshellarg().'
    },
    {
        rule_code: 'SEC-PHP-002',
        rule_name: 'Insecure Deserialization (PHP)',
        language: 'php',
        category: 'Insecure Deserialization',
        pattern: '\\bunserialize\\s*\\(',
        severity: 'High',
        description: 'Calling unserialize() on untrusted input can lead to PHP object injection vulnerabilities.',
        remediation: 'Use json_decode() for structured data instead of unserialize().'
    }
];

const ensureDefaultRules = async () => {
    const existingCount = await ScanRule.countDocuments();
    if (existingCount === 0) {
        await ScanRule.insertMany(DEFAULT_SCAN_RULES);
    }
};

module.exports = {
    DEFAULT_SCAN_RULES,
    ensureDefaultRules
};
