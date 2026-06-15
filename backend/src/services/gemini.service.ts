import { GoogleGenerativeAI } from '@google/generative-ai';
import { logger } from '../utils/logger';

interface AIReviewResult {
  summary: string;
  codeSmells: string[];
  refactoringSuggestions: string[];
  performanceImprovements: string[];
  securityRecommendations: string[];
  bestPractices: string[];
  maintainabilityScore: number;
  readabilityScore: number;
  performanceScore: number;
}

interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

class GeminiService {
  private client: GoogleGenerativeAI;
  private model: ReturnType<GoogleGenerativeAI['getGenerativeModel']>;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY!;
    this.client = new GoogleGenerativeAI(apiKey);
    this.model = this.client.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        maxOutputTokens: 4096,
        // @ts-expect-error - thinkingConfig is supported by gemini-2.5 models but may
        // not yet be in the installed SDK's type definitions
        thinkingConfig: { thinkingBudget: 0 },
      },
    });
  }

  // ─── Full Code Review ───────────────────────────────────────────────────────

  async reviewCode(
    codeSnippets: Array<{ filePath: string; content: string; language: string }>,
    issuesSummary: string
  ): Promise<AIReviewResult> {
    const codeContext = codeSnippets
      .slice(0, 5) // Limit to 5 files to avoid token limits
      .map((f) => `### File: ${f.filePath} (${f.language})\n\`\`\`${f.language}\n${f.content.slice(0, 2000)}\n\`\`\``)
      .join('\n\n');

    const prompt = `You are a senior software engineer conducting a thorough code review.

Analyze the following code and provide a structured review:

${codeContext}

Static analysis found these issues:
${issuesSummary}

Respond ONLY with valid JSON (no markdown, no backticks) in this exact structure:
{
  "summary": "Brief 2-3 sentence overview of code quality",
  "codeSmells": ["smell 1", "smell 2", "..."],
  "refactoringSuggestions": ["suggestion 1", "suggestion 2", "..."],
  "performanceImprovements": ["improvement 1", "improvement 2", "..."],
  "securityRecommendations": ["recommendation 1", "recommendation 2", "..."],
  "bestPractices": ["practice 1", "practice 2", "..."],
  "maintainabilityScore": 75,
  "readabilityScore": 80,
  "performanceScore": 70
}

Scores should be 0-100. Provide at least 3 items per array.`;

    try {
      const result = await this.model.generateContent(prompt);
      const text = result.response.text().trim();

      if (!text) {
        logger.error('Gemini review error: empty response text', {
          candidates: result.response.candidates,
          promptFeedback: result.response.promptFeedback,
        });
        return this.getFallbackReview();
      }

      // Clean up potential markdown wrapping
      const jsonText = text.replace(/^```json?\s*/i, '').replace(/\s*```$/i, '').trim();
      return JSON.parse(jsonText) as AIReviewResult;
    } catch (err: any) {
      logger.error('Gemini review error:', {
        message: err?.message,
        status: err?.status,
        statusText: err?.statusText,
        errorDetails: err?.errorDetails,
      });
      return this.getFallbackReview();
    }
  }

  // ─── Chat with Codebase ─────────────────────────────────────────────────────

  async chatWithCodebase(
    question: string,
    codeContext: string,
    history: ChatMessage[]
  ): Promise<string> {
    const systemPrompt = `You are an expert code analyzer AI assistant. You help developers understand and improve their code.
You have access to the following codebase:

${codeContext.slice(0, 8000)}

Answer questions about this code clearly and concisely. Be specific about line numbers and file names when relevant.`;

    const chat = this.model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: systemPrompt }],
        },
        {
          role: 'model',
          parts: [{ text: "I've analyzed the codebase and I'm ready to help. What would you like to know?" }],
        },
        ...history.map((m) => ({
          role: m.role,
          parts: [{ text: m.content }],
        })),
      ],
    });

    try {
      const result = await chat.sendMessage(question);
      const text = result.response.text();
      if (!text) {
        logger.error('Gemini chat error: empty response text', {
          candidates: result.response.candidates,
          promptFeedback: result.response.promptFeedback,
        });
        throw new Error('AI chat returned an empty response');
      }
      return text;
    } catch (err: any) {
      logger.error('Gemini chat error:', {
        message: err?.message,
        status: err?.status,
        statusText: err?.statusText,
        errorDetails: err?.errorDetails,
      });
      throw new Error('AI chat service temporarily unavailable');
    }
  }

  // ─── Explain Code ───────────────────────────────────────────────────────────

  async explainCode(code: string, language: string): Promise<string> {
    const prompt = `Explain this ${language} code in clear, concise terms suitable for a developer:

\`\`\`${language}
${code}
\`\`\`

Focus on: what it does, how it works, and any important patterns used.`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      logger.error('Gemini explain error:', err);
      return 'Code explanation unavailable at this time.';
    }
  }

  // ─── Generate Fix Suggestion ────────────────────────────────────────────────

  async generateFix(
    issueDescription: string,
    codeSnippet: string,
    language: string
  ): Promise<string> {
    const prompt = `Given this ${language} code issue:
Issue: ${issueDescription}

Code:
\`\`\`${language}
${codeSnippet}
\`\`\`

Provide a specific, implementable fix with the corrected code.`;

    try {
      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      logger.error('Gemini fix error:', err);
      return 'Fix suggestion unavailable at this time.';
    }
  }

  // ─── Fallback Review ────────────────────────────────────────────────────────

  private getFallbackReview(): AIReviewResult {
    return {
      summary: 'AI review temporarily unavailable. Static analysis results are still available.',
      codeSmells: ['Unable to analyze at this time'],
      refactoringSuggestions: ['Review static analysis results for improvement opportunities'],
      performanceImprovements: ['Consider profiling your application for bottlenecks'],
      securityRecommendations: ['Review OWASP Top 10 for security best practices'],
      bestPractices: ['Follow your language-specific style guide', 'Write unit tests for critical paths'],
      maintainabilityScore: 70,
      readabilityScore: 70,
      performanceScore: 70,
    };
  }
}

export const geminiService = new GeminiService();