import path from 'path';


export interface AnalysisResult {
  filePath: string;
  language: string;
  issues: DetectedIssue[];
  linesOfCode: number;
  complexity: number;
}

export interface DetectedIssue {
  type: 'bug' | 'security' | 'performance' | 'maintainability' | 'style';
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  title: string;
  description: string;
  lineStart: number;
  lineEnd?: number;
  column?: number;
  codeSnippet?: string;
  suggestion?: string;
}

export interface FileContent {
  filePath: string;
  content: string;
  language: string;
}

// ─── Main Analysis Engine ──────────────────────────────────────────────────────
export class StaticAnalysisEngine {
  analyze(files: FileContent[]): AnalysisResult[] {
    return files.map((file) => this.analyzeFile(file));
  }

  private analyzeFile(file: FileContent): AnalysisResult {
    const lines = file.content.split('\n');
    const issues: DetectedIssue[] = [];

    // Run all analyzers
    issues.push(
      ...this.detectSecurityIssues(lines, file.filePath),
      ...this.detectBugPatterns(lines, file.filePath),
      ...this.detectPerformanceIssues(lines, file.filePath),
      ...this.detectMaintainabilityIssues(lines, file.filePath),
      ...this.detectCodeSmells(lines, file.filePath, file.language)
    );

    return {
      filePath: file.filePath,
      language: file.language,
      issues,
      linesOfCode: lines.filter((l) => l.trim() && !l.trim().startsWith('//')).length,
      complexity: this.calculateComplexity(file.content),
    };
  }

  // ─── Security Detection ─────────────────────────────────────────────────────

  private detectSecurityIssues(lines: string[], filePath: string): DetectedIssue[] {
    const issues: DetectedIssue[] = [];

    lines.forEach((line, idx) => {
      const lineNum = idx + 1;

      // SQL Injection
   if (
  /query\s*\+\s*['"]/i.test(line) ||
  /execute\s*\(\s*["'`][^"'`]*\$\{/.test(line) ||
  /\.(query|execute)\s*\(\s*["'`][^"'`]*["'`]\s*\+/.test(line)
) {
        issues.push({
          type: 'security',
          category: 'sql_injection',
          severity: 'critical',
          title: 'Potential SQL Injection',
          description: 'String concatenation in SQL queries can allow SQL injection attacks.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Use parameterized queries or prepared statements instead of string concatenation.',
        });
      }

      // XSS
      if (/innerHTML\s*=|\.html\s*\(|dangerouslySetInnerHTML/.test(line) && /\$\{|req\.|user\.|input/i.test(line)) {
        issues.push({
          type: 'security',
          category: 'xss',
          severity: 'high',
          title: 'Potential XSS Vulnerability',
          description: 'Setting HTML content from user-controlled data can enable XSS attacks.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Sanitize user input before rendering as HTML, or use text content instead.',
        });
      }

      // Hardcoded Secrets
      const secretPatterns = [
        { regex: /(?:password|passwd|pwd)\s*=\s*['"][^'"]{4,}['"]/i, label: 'Hardcoded Password' },
        { regex: /(?:api_key|apikey|secret_key|access_key)\s*=\s*['"][^'"]{8,}['"]/i, label: 'Hardcoded API Key' },
        { regex: /(?:private_key|privatekey)\s*=\s*['"][^'"]{8,}['"]/i, label: 'Hardcoded Private Key' },
        { regex: /AWS_SECRET_ACCESS_KEY\s*=\s*['"][^'"]+['"]/i, label: 'Hardcoded AWS Secret' },
      ];

      secretPatterns.forEach(({ regex, label }) => {
        if (regex.test(line)) {
          issues.push({
            type: 'security',
            category: 'hardcoded_secret',
            severity: 'critical',
            title: label,
            description: 'Credentials should never be hardcoded in source code.',
            lineStart: lineNum,
            codeSnippet: line.trim().replace(/(['"])[^'"]{4,}(['"])/g, '"[REDACTED]"'),
            suggestion: 'Use environment variables or a secrets manager instead.',
          });
        }
      });

      // Weak crypto
      if (/md5\s*\(|sha1\s*\(|createHash\s*\(\s*['"]md5['"]\s*\)|createHash\s*\(\s*['"]sha1['"]\s*\)/i.test(line)) {
        issues.push({
          type: 'security',
          category: 'weak_password',
          severity: 'high',
          title: 'Weak Hashing Algorithm',
          description: 'MD5 and SHA1 are cryptographically broken and should not be used for security.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Use SHA-256 or bcrypt for password hashing.',
        });
      }

      // eval() usage
      if (/\beval\s*\(/.test(line) && !/\/\/.*eval/.test(line)) {
        issues.push({
          type: 'security',
          category: 'unsafe_api_call',
          severity: 'critical',
          title: 'Use of eval()',
          description: 'eval() can execute arbitrary code and poses a severe security risk.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Replace eval() with safer alternatives like JSON.parse() or Function constructors.',
        });
      }

      // Missing input validation (express routes)
      if (/router\.(get|post|put|delete|patch)\s*\(/i.test(line)) {
        const fnBody = lines.slice(idx, Math.min(idx + 10, lines.length)).join('\n');
        if (!/validate|sanitize|check\(|body\(|param\(|query\(/i.test(fnBody)) {
          issues.push({
            type: 'security',
            category: 'missing_validation',
            severity: 'medium',
            title: 'Missing Input Validation',
            description: 'Route handler may lack input validation.',
            lineStart: lineNum,
            suggestion: 'Add input validation using express-validator or Joi.',
          });
        }
      }
    });

    return issues;
  }

  // ─── Bug Detection ──────────────────────────────────────────────────────────

  private detectBugPatterns(lines: string[], _filePath: string): DetectedIssue[] {
    const issues: DetectedIssue[] = [];

    lines.forEach((line, idx) => {
      const lineNum = idx + 1;

      // == instead of ===
      if (/[^=!<>]==[^=]/.test(line) && !/\/\//.test(line.substring(0, line.indexOf('==')))) {
        issues.push({
          type: 'bug',
          category: 'undefined_variable',
          severity: 'medium',
          title: 'Loose Equality Comparison',
          description: 'Using == instead of === can cause unexpected type coercions.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Use === for strict equality comparison.',
        });
      }

      // Callback without error handling
      if (/\bcallback\s*\((?!err)/.test(line) || /function\s*\(\s*err\s*\)\s*\{[\s\S]{0,100}\}/.test(line)) {
        const fnContent = lines.slice(idx, Math.min(idx + 5, lines.length)).join('\n');
        if (/function\s*\(\s*err/.test(fnContent) && !/if\s*\(\s*err/.test(fnContent)) {
          issues.push({
            type: 'bug',
            category: 'missing_error_handling',
            severity: 'high',
            title: 'Missing Error Handling in Callback',
            description: 'Callback receives error parameter but does not handle it.',
            lineStart: lineNum,
            codeSnippet: line.trim(),
            suggestion: 'Always check the error parameter at the start of callbacks.',
          });
        }
      }

      // Promise without catch
      if (/\.then\s*\(/.test(line) && !lines.slice(idx, Math.min(idx + 5, lines.length)).join('\n').includes('.catch')) {
        issues.push({
          type: 'bug',
          category: 'missing_error_handling',
          severity: 'medium',
          title: 'Unhandled Promise Rejection',
          description: 'Promise chain lacks .catch() handler.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Add .catch() to handle rejected promises.',
        });
      }

      // Null/undefined access
      if (/\w+\.\w+/.test(line) && /\bnull\b|\bundefined\b/.test(line)) {
        issues.push({
          type: 'bug',
          category: 'undefined_variable',
          severity: 'low',
          title: 'Potential Null Reference',
          description: 'Accessing properties on potentially null/undefined values.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Use optional chaining (?.) or null checks before accessing properties.',
        });
      }
    });

    return issues;
  }

  // ─── Performance Detection ──────────────────────────────────────────────────

  private detectPerformanceIssues(lines: string[], _filePath: string): DetectedIssue[] {
    const issues: DetectedIssue[] = [];
    let inLoop = false;
    let loopDepth = 0;

    lines.forEach((line, idx) => {
      const lineNum = idx + 1;

      // Track loop depth
      if (/\b(for|while|forEach|map|filter|reduce)\b/.test(line)) {
        loopDepth++;
        inLoop = loopDepth > 0;

        // Nested loop detection
        if (loopDepth >= 2) {
          issues.push({
            type: 'performance',
            category: 'nested_loop',
            severity: loopDepth >= 3 ? 'high' : 'medium',
            title: `Nested Loop (depth ${loopDepth})`,
            description: `${loopDepth}-level nested loop detected. This results in O(n^${loopDepth}) complexity.`,
            lineStart: lineNum,
            codeSnippet: line.trim(),
            suggestion: 'Consider restructuring with maps, sets, or algorithm optimization.',
          });
        }
      }

      if (line.includes('{')) loopDepth = Math.max(0, loopDepth);
      if (line.includes('}')) loopDepth = Math.max(0, loopDepth - 1);

      // Synchronous file operations (Node.js)
      if (/\b(readFileSync|writeFileSync|execSync|spawnSync)\b/.test(line)) {
        issues.push({
          type: 'performance',
          category: 'expensive_operation',
          severity: 'medium',
          title: 'Synchronous File/Process Operation',
          description: 'Synchronous operations block the event loop.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Use async versions (readFile, writeFile, exec) with callbacks or promises.',
        });
      }

      // N+1 query patterns
      if (inLoop && /\.(find|findOne|findById|save|update)\s*\(/.test(line)) {
        issues.push({
          type: 'performance',
          category: 'n_plus_one',
          severity: 'high',
          title: 'Potential N+1 Query',
          description: 'Database query inside a loop can cause N+1 query problems.',
          lineStart: lineNum,
          codeSnippet: line.trim(),
          suggestion: 'Batch queries outside the loop using $in or population.',
        });
      }

      // Memory leaks: large array operations
      if (/setInterval\s*\(/.test(line)) {
        const nearbyCode = lines.slice(idx, Math.min(idx + 20, lines.length)).join('\n');
        if (!nearbyCode.includes('clearInterval')) {
          issues.push({
            type: 'performance',
            category: 'memory_leak',
            severity: 'medium',
            title: 'Potential Memory Leak: Uncleaned Interval',
            description: 'setInterval without corresponding clearInterval can cause memory leaks.',
            lineStart: lineNum,
            codeSnippet: line.trim(),
            suggestion: 'Store interval reference and call clearInterval on component unmount or cleanup.',
          });
        }
      }
    });

    return issues;
  }

  // ─── Maintainability Detection ──────────────────────────────────────────────

  private detectMaintainabilityIssues(lines: string[], _filePath: string): DetectedIssue[] {
    const issues: DetectedIssue[] = [];

    // Long functions (> 50 lines)
    let fnStart = -1;
    let braceDepth = 0;

    lines.forEach((line, idx) => {
      if (/(?:function\s+\w+|const\s+\w+\s*=\s*(?:async\s+)?\(|=>\s*\{)/.test(line)) {
        if (fnStart === -1) {
          fnStart = idx;
          braceDepth = 0;
        }
      }

      braceDepth += (line.match(/\{/g) || []).length;
      braceDepth -= (line.match(/\}/g) || []).length;

      if (fnStart !== -1 && braceDepth <= 0) {
        const fnLength = idx - fnStart + 1;
        if (fnLength > 50) {
          issues.push({
            type: 'maintainability',
            category: 'large_function',
            severity: fnLength > 100 ? 'high' : 'medium',
            title: `Large Function (${fnLength} lines)`,
            description: `Function spans ${fnLength} lines, exceeding the recommended 50-line limit.`,
            lineStart: fnStart + 1,
            lineEnd: idx + 1,
            suggestion: 'Break this function into smaller, single-responsibility functions.',
          });
        }
        fnStart = -1;
        braceDepth = 0;
      }
    });

    // TODO/FIXME comments
    lines.forEach((line, idx) => {
      if (/\/\/\s*(TODO|FIXME|HACK|XXX|BUG):/i.test(line)) {
        issues.push({
          type: 'maintainability',
          category: 'dead_code',
          severity: 'info',
          title: 'Technical Debt Marker',
          description: 'Code contains unresolved TODO/FIXME marker.',
          lineStart: idx + 1,
          codeSnippet: line.trim(),
          suggestion: 'Address technical debt markers or create tracked issues.',
        });
      }
    });

    // Magic numbers
    lines.forEach((line, idx) => {
      const magicNumbers = line.match(/(?<![.\d])\b([2-9]\d{2,}|[1-9]\d{3,})\b(?![.\d])/g);
      if (magicNumbers && !/const|let|var|\/\//.test(line)) {
        issues.push({
          type: 'maintainability',
          category: 'high_complexity',
          severity: 'low',
          title: 'Magic Number',
          description: `Unexplained numeric literal: ${magicNumbers[0]}`,
          lineStart: idx + 1,
          codeSnippet: line.trim(),
          suggestion: 'Replace magic numbers with named constants.',
        });
      }
    });

    return issues;
  }

  // ─── Code Smells ────────────────────────────────────────────────────────────

  private detectCodeSmells(lines: string[], _filePath: string, language: string): DetectedIssue[] {
    const issues: DetectedIssue[] = [];

    if (!['javascript', 'typescript'].includes(language)) return issues;

    // console.log in production code
    lines.forEach((line, idx) => {
      if (/console\.(log|warn|error|debug)\s*\(/.test(line) && !/\/\//.test(line.trim().slice(0, 2))) {
        issues.push({
          type: 'maintainability',
          category: 'dead_code',
          severity: 'low',
          title: 'Console Statement',
          description: 'console.log statements should not be in production code.',
          lineStart: idx + 1,
          codeSnippet: line.trim(),
          suggestion: 'Remove console statements or replace with a proper logging library.',
        });
      }
    });

    // Duplicate code detection (simplified: exact duplicate lines > 5)
    const lineFrequency = new Map<string, number[]>();
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (trimmed.length > 20 && !trimmed.startsWith('//')) {
        if (!lineFrequency.has(trimmed)) lineFrequency.set(trimmed, []);
        lineFrequency.get(trimmed)!.push(idx + 1);
      }
    });

    lineFrequency.forEach((occurrences, line) => {
      if (occurrences.length >= 3) {
        issues.push({
          type: 'maintainability',
          category: 'duplicate_code',
          severity: 'medium',
          title: `Duplicate Code (${occurrences.length} occurrences)`,
          description: `This code pattern appears ${occurrences.length} times in this file.`,
          lineStart: occurrences[0],
          codeSnippet: line,
          suggestion: 'Extract repeated code into a reusable function.',
        });
      }
    });

    return issues;
  }

  // ─── Cyclomatic Complexity ──────────────────────────────────────────────────

  private calculateComplexity(content: string): number {
    const decisionPoints = [
      /\bif\s*\(/g,
      /\belse\s+if\s*\(/g,
      /\bfor\s*\(/g,
      /\bwhile\s*\(/g,
      /\bcase\s+/g,
      /\bcatch\s*\(/g,
      /\?\s*[^:]/g,
      /&&|\|\|/g,
    ];

    let complexity = 1;
    decisionPoints.forEach((pattern) => {
      const matches = content.match(pattern);
      if (matches) complexity += matches.length;
    });

    return complexity;
  }

  // ─── Quality Scoring ────────────────────────────────────────────────────────

  calculateScores(results: AnalysisResult[]): {
    security: number;
    performance: number;
    maintainability: number;
    readability: number;
    overall: number;
  } {
    const allIssues = results.flatMap((r) => r.issues);

    const severityWeights = { critical: 20, high: 10, medium: 5, low: 2, info: 0 };

    const categoryScores = (type: string) => {
      const typeIssues = allIssues.filter((i) => i.type === type);
      const totalDeduction = typeIssues.reduce(
        (sum, issue) => sum + (severityWeights[issue.severity] || 0),
        0
      );
      return Math.max(0, 100 - totalDeduction);
    };

    const security = categoryScores('security');
    const performance = categoryScores('performance');
    const maintainability = categoryScores('maintainability');

    // Readability based on complexity and code smells
    const avgComplexity = results.reduce((s, r) => s + r.complexity, 0) / (results.length || 1);
    const readability = Math.max(0, 100 - avgComplexity * 2);

    const overall = Math.round((security + performance + maintainability + readability) / 4);

    return {
      security: Math.round(security),
      performance: Math.round(performance),
      maintainability: Math.round(maintainability),
      readability: Math.round(readability),
      overall,
    };
  }

  // ─── Detect Language ────────────────────────────────────────────────────────

  static detectLanguage(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const langMap: Record<string, string> = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.java': 'java',
      '.py': 'python',
    };
    return langMap[ext] || 'unknown';
  }
}
