import { Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import unzipper from 'unzipper';
import multer from 'multer';
import { Scan, Issue, Project } from '../models';
import { AppError } from '../utils/AppError';
import { AuthRequest } from '../middleware/auth';
import { StaticAnalysisEngine, FileContent } from '../services/analysis.engine';
import { geminiService } from '../services/gemini.service';
import { getIO, emitToUser } from '../socket';
import { createNotification } from '../services/notification.service';

const analysisEngine = new StaticAnalysisEngine();

// Multer config for ZIP uploads
const storage = multer.diskStorage({
  destination: '/tmp/codewatch-uploads',
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});

export const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'application/zip' || file.originalname.endsWith('.zip')) {
      cb(null, true);
    } else {
      cb(new Error('Only ZIP files are allowed'));
    }
  },
});

// ─── Upload & Scan ZIP ─────────────────────────────────────────────────────────
export const uploadAndScan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const zipPath = (req.file as Express.Multer.File)?.path;

  try {
    if (!zipPath) throw new AppError('No file uploaded', 400);

    const { projectId, branch } = req.body;
    const userId = req.user!._id;

    const project = await Project.findOne({
      _id: projectId,
      $or: [{ owner: userId }, { 'members.user': userId }],
    });
    if (!project) throw new AppError('Project not found', 404);

    // Create scan record
    const scan = await Scan.create({
      project: projectId,
      initiatedBy: userId,
      status: 'pending',
      branch: branch || 'main',
    });

    // Respond immediately, process async
    res.status(202).json({
      success: true,
      message: 'Scan started',
      data: { scanId: scan._id },
    });

    // Run scan pipeline asynchronously
    runScanPipeline(scan._id.toString(), zipPath, projectId.toString(), userId.toString(), project.name);
  } catch (err) {
    if (zipPath) fs.unlink(zipPath, () => {});
    next(err);
  }
};

// ─── Core Scan Pipeline ────────────────────────────────────────────────────────
async function runScanPipeline(
  scanId: string,
  zipPath: string,
  projectId: string,
  userId: string,
  projectName: string
): Promise<void> {
  const scan = await Scan.findById(scanId);
  if (!scan) return;

  const startTime = Date.now();

  try {
    // Update status to running
    scan.status = 'running';
    scan.startedAt = new Date();
    await scan.save();

    emitToUser(userId, 'SCAN_STARTED', { scanId, projectId, projectName });
    emitToUser(userId, 'SCAN_PROGRESS', { scanId, progress: 5, stage: 'Extracting files...' });

    // Extract ZIP
    const extractPath = `/tmp/codewatch-extract-${scanId}`;
    fs.mkdirSync(extractPath, { recursive: true });

    await new Promise<void>((resolve, reject) => {
      fs.createReadStream(zipPath)
        .pipe(unzipper.Extract({ path: extractPath }))
        .on('close', resolve)
        .on('error', reject);
    });

    emitToUser(userId, 'SCAN_PROGRESS', { scanId, progress: 20, stage: 'Reading source files...' });

    // Collect source files
    const files = collectFiles(extractPath);
    const fileContents: FileContent[] = files.map((fp) => ({
      
      filePath: fp.replace(extractPath, ''),
      content: fs.readFileSync(fp, 'utf-8'),
      language: StaticAnalysisEngine.detectLanguage(fp),
    })).filter((f) => f.language !== 'unknown');

    scan.filesScanned = fileContents.length;
    scan.linesScanned = fileContents.reduce((s, f) => s + f.content.split('\n').length, 0);

    emitToUser(userId, 'SCAN_PROGRESS', { scanId, progress: 40, stage: 'Running static analysis...' });

    // Run static analysis
    const analysisResults = analysisEngine.analyze(fileContents);
    const scores = analysisEngine.calculateScores(analysisResults);
    scan.scores = scores;

    emitToUser(userId, 'SCAN_PROGRESS', { scanId, progress: 60, stage: 'Detecting vulnerabilities...' });

    // Save issues to DB
const allDetectedIssues = analysisResults.flatMap((r) =>
  r.issues.map((issue) => ({
    scan: scanId,
    project: projectId,
    filePath: r.filePath,
    ...issue,
  }))
);
    if (allDetectedIssues.length > 0) {
      await Issue.insertMany(allDetectedIssues);

      // Emit critical/high issues as they're found
      allDetectedIssues
        .filter((i) => i.severity === 'critical' || i.severity === 'high')
        .forEach((issue) => {
          if (issue.type === 'security') {
            emitToUser(userId, 'NEW_VULNERABILITY', { scanId, issue: issue as any });
          } else {
            emitToUser(userId, 'NEW_BUG', { scanId, issue: issue as any });
          }
        });
    }

    // Build summary
    const summary = {
      totalIssues: allDetectedIssues.length,
      critical: allDetectedIssues.filter((i) => i.severity === 'critical').length,
      high: allDetectedIssues.filter((i) => i.severity === 'high').length,
      medium: allDetectedIssues.filter((i) => i.severity === 'medium').length,
      low: allDetectedIssues.filter((i) => i.severity === 'low').length,
      bugs: allDetectedIssues.filter((i) => i.type === 'bug').length,
      vulnerabilities: allDetectedIssues.filter((i) => i.type === 'security').length,
      codeSmells: allDetectedIssues.filter((i) => i.type === 'maintainability').length,
      duplications: allDetectedIssues.filter((i) => i.category === 'duplicate_code').length,
    };
    scan.summary = summary;

    emitToUser(userId, 'SCAN_PROGRESS', { scanId, progress: 80, stage: 'Running AI analysis...' });

    // AI Review
    const issuesSummary = allDetectedIssues
      .slice(0, 20)
      .map((i) => `[${i.severity}] ${i.type}: ${i.title} in ${i.filePath}:${i.lineStart}`)
      .join('\n');

    const aiReview = await geminiService.reviewCode(
      fileContents.slice(0, 3),
      issuesSummary
    );
    scan.aiReview = aiReview;

    scan.status = 'completed';
    scan.completedAt = new Date();
    scan.duration = Date.now() - startTime;
    await scan.save();

    // Update project scores
    await Project.findByIdAndUpdate(projectId, {
      qualityScore: scores.overall,
      securityScore: scores.security,
      lastScanAt: new Date(),
      $inc: { totalScans: 1 },
    });

    emitToUser(userId, 'SCAN_PROGRESS', { scanId, progress: 100, stage: 'Scan complete!' });
    emitToUser(userId, 'SCAN_COMPLETED', { scanId, projectId, summary });

    await createNotification(userId, {
      type: 'scan_completed',
      title: 'Scan Completed',
      message: `${projectName} scan completed. Found ${summary.totalIssues} issues.`,
      data: { scanId, projectId },
    });

    // Cleanup
    fs.rmSync(extractPath, { recursive: true, force: true });
    fs.unlink(zipPath, () => {});
  } catch (err: any) {
    scan.status = 'failed';
    scan.errorMessage = err.message;
    await scan.save();

    emitToUser(userId, 'SCAN_FAILED', { scanId, error: err.message });
    fs.rmSync(`/tmp/codewatch-extract-${scanId}`, { recursive: true, force: true });
    fs.unlink(zipPath, () => {});
  }
}

// ─── File Collector ────────────────────────────────────────────────────────────
function collectFiles(dir: string, maxFiles = 200): string[] {
  const supportedExts = ['.js', '.jsx', '.ts', '.tsx', '.java', '.py'];
  const ignoreDirs = ['node_modules', '.git', 'dist', 'build', '__pycache__', '.next'];
  const files: string[] = [];

  function walk(current: string): void {
    if (files.length >= maxFiles) return;
    const entries = fs.readdirSync(current, { withFileTypes: true });

    for (const entry of entries) {
      if (files.length >= maxFiles) break;
      const fullPath = path.join(current, entry.name);

      if (entry.isDirectory()) {
        if (!ignoreDirs.includes(entry.name)) walk(fullPath);
      } else if (entry.isFile() && supportedExts.includes(path.extname(entry.name))) {
        const stat = fs.statSync(fullPath);
        if (stat.size < 500 * 1024) files.push(fullPath); // Skip files > 500KB
      }
    }
  }

  walk(dir);
  return files;
}

// ─── Get Scans ─────────────────────────────────────────────────────────────────
export const getScans = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { projectId, page = 1, limit = 10, status } = req.query;
    const userId = req.user!._id;

    const query: any = {};
    if (projectId) {
      const project = await Project.findOne({
        _id: projectId,
        $or: [{ owner: userId }, { 'members.user': userId }],
      });
      if (!project) throw new AppError('Project not found', 404);
      query.project = projectId;
    }
    if (status) query.status = status;

    const [scans, total] = await Promise.all([
      Scan.find(query)
        .populate('project', 'name')
        .populate('initiatedBy', 'name avatar')
        .sort({ createdAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit),
      Scan.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: { scans },
      pagination: { page: +page, limit: +limit, total, totalPages: Math.ceil(total / +limit), hasNext: +page * +limit < total, hasPrev: +page > 1 },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Get Single Scan ───────────────────────────────────────────────────────────
export const getScan = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20, severity, type } = req.query;

    const scan = await Scan.findById(id)
      .populate('project', 'name language')
      .populate('initiatedBy', 'name avatar email');

    if (!scan) throw new AppError('Scan not found', 404);

    // Get issues
    const issueQuery: any = { scan: id };
    if (severity) issueQuery.severity = severity;
    if (type) issueQuery.type = type;

    const [issues, totalIssues] = await Promise.all([
      Issue.find(issueQuery)
        .sort({ severity: 1, createdAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit),
      Issue.countDocuments(issueQuery),
    ]);

    res.json({
      success: true,
      data: { scan, issues },
      pagination: { page: +page, limit: +limit, total: totalIssues, totalPages: Math.ceil(totalIssues / +limit), hasNext: +page * +limit < totalIssues, hasPrev: +page > 1 },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Resolve Issue ─────────────────────────────────────────────────────────────
export const resolveIssue = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { issueId } = req.params;
    const issue = await Issue.findByIdAndUpdate(
      issueId,
      { isResolved: true, resolvedBy: req.user!._id, resolvedAt: new Date() },
      { new: true }
    );
    if (!issue) throw new AppError('Issue not found', 404);
    res.json({ success: true, data: { issue }, message: 'Issue resolved' });
  } catch (err) {
    next(err);
  }
};
