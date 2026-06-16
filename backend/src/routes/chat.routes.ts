import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { Scan, Issue, IUserDocument } from '../models';
import { geminiService } from '../services/gemini.service';
import { AppError } from '../utils/AppError';

const router = Router();
router.use(authenticate);

router.post('/:scanId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { scanId } = req.params;
    const { message, history = [] } = req.body as {
      message: string;
      history: Array<{ role: string; content: string }>;
    };

    if (!message) throw new AppError('Message is required', 400);

    const scan = await Scan.findById(scanId).populate('project', 'name');
    if (!scan) throw new AppError('Scan not found', 404);

    const issues = await Issue.find({ scan: scanId })
      .limit(50)
      .select('type severity title filePath lineStart description');

    const codeContext = `
Project: ${(scan.project as any)?.name}
Files Scanned: ${scan.filesScanned}
Lines of Code: ${scan.linesScanned}

Quality Scores:
- Overall: ${scan.scores.overall}/100
- Security: ${scan.scores.security}/100
- Performance: ${scan.scores.performance}/100
- Maintainability: ${scan.scores.maintainability}/100

Issues Found (${issues.length} total):
${issues.map((i) => `[${i.severity.toUpperCase()}] ${i.type}: ${i.title} - ${i.filePath}:${i.lineStart}\n  ${i.description}`).join('\n')}

AI Review Summary:
${scan.aiReview?.summary || 'Not available'}
${scan.aiReview?.securityRecommendations?.length ? '\nSecurity: ' + scan.aiReview.securityRecommendations.join(', ') : ''}
${scan.aiReview?.refactoringSuggestions?.length ? '\nRefactoring: ' + scan.aiReview.refactoringSuggestions.join(', ') : ''}
    `.trim();

    const response = await geminiService.chatWithCodebase(
      message,
      codeContext,
      history.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        content: m.content,
      })) as Array<{ role: 'user' | 'model'; content: string }>
    );

    res.json({ success: true, data: { response } });
  } catch (err) {
    next(err);
  }
});

export default router;
