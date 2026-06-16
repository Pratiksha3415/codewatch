import { StaticAnalysisEngine, FileContent } from '../services/analysis.engine';

describe('StaticAnalysisEngine', () => {
  const engine = new StaticAnalysisEngine();

  describe('detectLanguage', () => {
    it('detects TypeScript files', () => {
      expect(StaticAnalysisEngine.detectLanguage('src/index.ts')).toBe('typescript');
    });

    it('detects JavaScript files', () => {
      expect(StaticAnalysisEngine.detectLanguage('app.js')).toBe('javascript');
    });

    it('detects Python files', () => {
      expect(StaticAnalysisEngine.detectLanguage('main.py')).toBe('python');
    });

    it('returns unknown for unsupported extensions', () => {
      expect(StaticAnalysisEngine.detectLanguage('README.md')).toBe('unknown');
    });
  });

  describe('analyze - security detection', () => {
    it('detects hardcoded API keys', () => {
      const files: FileContent[] = [
        {
          filePath: 'config.js',
          language: 'javascript',
          content: `const apiKey = "sk_live_abcdef123456789";`,
        },
      ];

      const [result] = engine.analyze(files);
      const secretIssue = result.issues.find((i) => i.category === 'hardcoded_secret');

      expect(secretIssue).toBeDefined();
      expect(secretIssue?.severity).toBe('critical');
    });

    it('detects eval() usage', () => {
      const files: FileContent[] = [
        {
          filePath: 'unsafe.js',
          language: 'javascript',
          content: `function run(input) {\n  return eval(input);\n}`,
        },
      ];

      const [result] = engine.analyze(files);
      const evalIssue = result.issues.find((i) => i.category === 'unsafe_api_call');

      expect(evalIssue).toBeDefined();
      expect(evalIssue?.severity).toBe('critical');
    });

    it('detects SQL injection patterns', () => {
      const files: FileContent[] = [
        {
          filePath: 'db.js',
          language: 'javascript',
          content: `db.query("SELECT * FROM users WHERE id = " + userId);`,
        },
      ];

      const [result] = engine.analyze(files);
      const sqlIssue = result.issues.find((i) => i.category === 'sql_injection');

      expect(sqlIssue).toBeDefined();
      expect(sqlIssue?.severity).toBe('critical');
    });
  });

  describe('analyze - bug detection', () => {
    it('detects loose equality comparisons', () => {
      const files: FileContent[] = [
        {
          filePath: 'compare.js',
          language: 'javascript',
          content: `if (a == b) { console.log('equal'); }`,
        },
      ];

      const [result] = engine.analyze(files);
      const looseEq = result.issues.find((i) => i.title === 'Loose Equality Comparison');

      expect(looseEq).toBeDefined();
    });
  });

  describe('analyze - performance detection', () => {
    it('detects nested loops', () => {
      const files: FileContent[] = [
        {
          filePath: 'loops.js',
          language: 'javascript',
          content: `
for (let i = 0; i < 10; i++) {
  for (let j = 0; j < 10; j++) {
    console.log(i, j);
  }
}`,
        },
      ];

      const [result] = engine.analyze(files);
      const nestedLoop = result.issues.find((i) => i.category === 'nested_loop');

      expect(nestedLoop).toBeDefined();
    });
  });

  describe('calculateScores', () => {
    it('returns 100 for clean code with no issues', () => {
      const files: FileContent[] = [
        {
          filePath: 'clean.js',
          language: 'javascript',
          content: `function add(a, b) {\n  return a + b;\n}`,
        },
      ];

      const results = engine.analyze(files);
      const scores = engine.calculateScores(results);

      expect(scores.security).toBe(100);
      expect(scores.overall).toBeGreaterThan(80);
    });

    it('reduces security score for critical issues', () => {
      const files: FileContent[] = [
        {
          filePath: 'bad.js',
          language: 'javascript',
          content: `const password = "hardcoded123456";\neval(userInput);`,
        },
      ];

      const results = engine.analyze(files);
      const scores = engine.calculateScores(results);

      expect(scores.security).toBeLessThan(100);
    });
  });
});
