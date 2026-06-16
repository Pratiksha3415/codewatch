import { Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import mongoose from 'mongoose';
import { Project, Scan, Issue } from '../models';
import { AppError } from '../utils/AppError';
import { AuthRequest } from '../middleware/auth';


// ─── Create Project ────────────────────────────────────────────────────────────
export const createProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) throw new AppError('Validation failed', 400);
    const { name, description, languages, repositoryUrl } = req.body;
    
    const userId = req.user!._id;

    const project = await Project.create({
      name,
      description,
      languages,
      repositoryUrl,
      owner: userId,
      members: [{ user: userId, role: req.user!.role }],
    });

    res.status(201).json({ success: true, data: { project }, message: 'Project created' });
  } catch (err) {
    console.error('CREATE PROJECT ERROR:', err);
  next(err);
  }
};

// ─── Get Projects ──────────────────────────────────────────────────────────────
export const getProjects = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!._id;
    const { page = 1, limit = 10, search } = req.query;

    const query: any = {
      $or: [{ owner: userId }, { 'members.user': userId }],
      isArchived: false,
    };

    if (search) {
      query.$text = { $search: search as string };
    }

    const [projects, total] = await Promise.all([
      Project.find(query)
        .populate('owner', 'name email avatar')
        .sort({ updatedAt: -1 })
        .skip((+page - 1) * +limit)
        .limit(+limit),
      Project.countDocuments(query),
    ]);

    res.json({
      success: true,
      data: { projects },
      pagination: {
        page: +page,
        limit: +limit,
        total,
        totalPages: Math.ceil(total / +limit),
        hasNext: +page * +limit < total,
        hasPrev: +page > 1,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Get Project ───────────────────────────────────────────────────────────────
export const getProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const project = await Project.findOne({
      _id: id,
      $or: [{ owner: userId }, { 'members.user': userId }],
    }).populate('owner', 'name email avatar').populate('members.user', 'name email avatar');

    if (!project) throw new AppError('Project not found', 404);

    // Get recent scans
    const recentScans = await Scan.find({ project: id })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('initiatedBy', 'name avatar');

    res.json({ success: true, data: { project, recentScans } });
  } catch (err) {
    next(err);
  }
};

// ─── Update Project ────────────────────────────────────────────────────────────
export const updateProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const project = await Project.findOne({ _id: id, owner: userId });
    if (!project) throw new AppError('Project not found or insufficient permissions', 404);

    const { name, description, language, repositoryUrl, defaultBranch } = req.body;
    Object.assign(project, { name, description, language, repositoryUrl, defaultBranch });
    await project.save();

    res.json({ success: true, data: { project }, message: 'Project updated' });
  } catch (err) {
    next(err);
  }
};

// ─── Delete Project ────────────────────────────────────────────────────────────
export const deleteProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const project = await Project.findOne({ _id: id, owner: userId });
    if (!project) throw new AppError('Project not found or insufficient permissions', 404);

    // Cascade delete related data
    const scanIds = await Scan.find({ project: id }).distinct('_id');
    await Issue.deleteMany({ scan: { $in: scanIds } });
    await Scan.deleteMany({ project: id });
    await project.deleteOne();

    res.json({ success: true, message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
};

// ─── Archive Project ───────────────────────────────────────────────────────────
export const archiveProject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user!._id;

    const project = await Project.findOneAndUpdate(
      { _id: id, owner: userId },
      { isArchived: true },
      { new: true }
    );

    if (!project) throw new AppError('Project not found', 404);
    res.json({ success: true, data: { project }, message: 'Project archived' });
  } catch (err) {
    next(err);
  }
};

// ─── Get Project Stats ─────────────────────────────────────────────────────────
export const getProjectStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
const projectId = Array.isArray(id) ? id[0] : id;


    const [scanStats, issueStats, recentScans] = await Promise.all([
      Scan.aggregate([
        { $match: { project: new mongoose.Types.ObjectId(projectId), status: 'completed' } },
        {
          $group: {
            _id: null,
            totalScans: { $sum: 1 },
            avgSecurity: { $avg: '$scores.security' },
            avgPerformance: { $avg: '$scores.performance' },
            avgMaintainability: { $avg: '$scores.maintainability' },
            avgOverall: { $avg: '$scores.overall' },
          },
        },
      ]),
      Issue.aggregate([
        { $match: { project: new mongoose.Types.ObjectId(projectId) } },
        {
          $group: {
            _id: '$severity',
            count: { $sum: 1 },
          },
        },
      ]),
      Scan.find({ project: id, status: 'completed' })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('scores summary createdAt'),
    ]);

    res.json({
      success: true,
      data: {
        stats: scanStats[0] || {},
        issueSeverity: issueStats,
        trend: recentScans.reverse(),
      },
    });
  } catch (err) {
    next(err);
  }
};

// ─── Dashboard Stats ───────────────────────────────────────────────────────────
export const getDashboardStats = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user!._id;

    const userProjectIds = await Project.find({
      $or: [{ owner: userId }, { 'members.user': userId }],
    }).distinct('_id');

    const [totalProjects, totalScans, issueAgg, recentScans] = await Promise.all([
      Project.countDocuments({
        $or: [{ owner: userId }, { 'members.user': userId }],
        isArchived: false,
      }),
      Scan.countDocuments({ project: { $in: userProjectIds } }),
      Issue.aggregate([
        { $match: { project: { $in: userProjectIds } } },
        {
          $group: {
            _id: null,
            totalBugs: { $sum: { $cond: [{ $eq: ['$type', 'bug'] }, 1, 0] } },
            totalVulnerabilities: { $sum: { $cond: [{ $eq: ['$type', 'security'] }, 1, 0] } },
          },
        },
      ]),
      Scan.find({ project: { $in: userProjectIds } })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('project', 'name')
        .populate('initiatedBy', 'name avatar'),
    ]);

    res.json({
      success: true,
      data: {
        totalProjects,
        totalScans,
        bugsFound: issueAgg[0]?.totalBugs || 0,
        vulnerabilitiesFound: issueAgg[0]?.totalVulnerabilities || 0,
        recentScans,
      },
    });
  } catch (err) {
    next(err);
  }
};
