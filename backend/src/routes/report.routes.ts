import { Router, Request, Response, NextFunction } from 'express';
// @ts-ignore - pdfkit has no bundled TypeScript declarations in this project
import PDFDocument from 'pdfkit';
// @ts-ignore
import { authenticate } from '../middleware/auth';
import { Scan, Issue, Report, Project } from '../models';
import { AppError } from '../utils/AppError';

const router = Router();
router.use(authenticate);

router.post('/generate/:scanId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { scanId } = req.params;
    const scan = await Scan.findById(scanId).populate('project', 'name').populate('initiatedBy', 'name');
    if (!scan) throw new AppError('Scan not found', 404);

    const issues = await Issue.find({ scan: scanId }).sort({ severity: 1 }).limit(100);

    const doc = new PDFDocument({ margin: 50 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', async () => {
      const buffer = Buffer.concat(chunks);
      const project = scan.project as any;

      // In production, upload to Cloudinary/S3 and store URL
      // For now, return directly
      const report = await Report.create({
        scan: scanId,
        project: project._id,
        generatedBy: (req.user as any)._id,
        title: `${project.name} - Scan Report`,
        fileUrl: `data:application/pdf;base64,${buffer.toString('base64')}`,
        fileKey: `reports/${scanId}.pdf`,
        fileSize: buffer.length,
        format: 'pdf',
      });

      res.json({ success: true, data: { report, pdfBase64: buffer.toString('base64') } });
    });

    // ─── PDF Content ────────────────────────────────────────────────────────
    const project = scan.project as any;

    doc.fontSize(24).fillColor('#1a1a2e').text('CodeWatch', { align: 'center' });
    doc.fontSize(18).fillColor('#333').text('Code Review Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Project: ${project.name}`, { align: 'center' });
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
    doc.text(`Status: ${scan.status.toUpperCase()}`, { align: 'center' });

    doc.addPage();
    doc.fontSize(16).fillColor('#1a1a2e').text('Executive Summary');
    doc.moveDown(0.5);
    doc.fontSize(12).fillColor('#333');
    doc.text(`Files Scanned: ${scan.filesScanned}`);
    doc.text(`Lines of Code: ${scan.linesScanned.toLocaleString()}`);
    doc.text(`Total Issues: ${scan.summary.totalIssues}`);
    doc.moveDown();

    doc.fontSize(14).text('Quality Scores');
    doc.fontSize(12);
    doc.text(`Overall: ${scan.scores.overall}/100`);
    doc.text(`Security: ${scan.scores.security}/100`);
    doc.text(`Performance: ${scan.scores.performance}/100`);
    doc.text(`Maintainability: ${scan.scores.maintainability}/100`);
    doc.text(`Readability: ${scan.scores.readability}/100`);
    doc.moveDown();

    doc.fontSize(14).text('Issue Breakdown');
    doc.fontSize(12);
    doc.text(`Critical: ${scan.summary.critical}`, { continued: true }).fillColor('#dc2626');
    doc.text(' ■');
    doc.fillColor('#333').text(`High: ${scan.summary.high}`);
    doc.text(`Medium: ${scan.summary.medium}`);
    doc.text(`Low: ${scan.summary.low}`);

    if (scan.aiReview) {
      doc.addPage();
      doc.fontSize(16).fillColor('#1a1a2e').text('AI Code Review');
      doc.moveDown(0.5);
      doc.fontSize(12).fillColor('#333').text(scan.aiReview.summary);
      doc.moveDown();

      if (scan.aiReview.securityRecommendations.length > 0) {
        doc.fontSize(14).text('Security Recommendations');
        scan.aiReview.securityRecommendations.forEach((rec) => {
          doc.fontSize(12).text(`• ${rec}`);
        });
        doc.moveDown();
      }

      if (scan.aiReview.refactoringSuggestions.length > 0) {
        doc.fontSize(14).text('Refactoring Suggestions');
        scan.aiReview.refactoringSuggestions.forEach((s) => {
          doc.fontSize(12).text(`• ${s}`);
        });
      }
    }

    doc.addPage();
    doc.fontSize(16).fillColor('#1a1a2e').text('Issues Detail');
    doc.moveDown(0.5);

    const sevColors: Record<string, string> = {
      critical: '#dc2626',
      high: '#ea580c',
      medium: '#d97706',
      low: '#65a30d',
      info: '#6b7280',
    };

    issues.slice(0, 50).forEach((issue, i) => {
      if (i > 0 && i % 20 === 0) doc.addPage();
      doc.fontSize(11).fillColor(sevColors[issue.severity] || '#333').text(`[${issue.severity.toUpperCase()}] ${issue.title}`);
      doc.fillColor('#555').fontSize(10).text(`${issue.filePath}:${issue.lineStart}`);
      doc.text(issue.description);
      if (issue.suggestion) doc.fillColor('#2563eb').text(`Fix: ${issue.suggestion}`);
      doc.moveDown(0.5);
    });

    doc.end();
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req: Request, res, next) => {
  try {
    const { projectId } = req.query;
    const query: any = {};
    if (projectId) query.project = projectId;

    const reports = await Report.find(query)
      .populate('generatedBy', 'name')
      .populate('scan', 'scores summary')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({ success: true, data: { reports } });
  } catch (err) { next(err); }
});

export default router;
