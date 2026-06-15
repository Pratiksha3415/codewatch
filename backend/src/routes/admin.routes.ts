import { Router } from 'express';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { User, Project, Scan, Issue } from '../models';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get('/analytics', async (_req, res, next) => {
  try {
    const [
      totalUsers, totalProjects, totalScans, totalIssues,
      activeUsersToday, scansToday, avgScores
    ] = await Promise.all([
      User.countDocuments({ isActive: true }),
      Project.countDocuments({ isArchived: false }),
      Scan.countDocuments(),
      Issue.countDocuments(),
      User.countDocuments({ lastLoginAt: { $gte: new Date(Date.now() - 86400000) } }),
      Scan.countDocuments({ createdAt: { $gte: new Date(Date.now() - 86400000) } }),
      Scan.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, avgOverall: { $avg: '$scores.overall' }, avgSecurity: { $avg: '$scores.security' } } },
      ]),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers, totalProjects, totalScans, totalIssues,
        activeUsersToday, scansToday,
        averageQualityScore: Math.round(avgScores[0]?.avgOverall || 0),
        averageSecurityScore: Math.round(avgScores[0]?.avgSecurity || 0),
      },
    });
  } catch (err) { next(err); }
});

router.get('/users', async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search, role } = req.query;
    const query: any = {};
    if (search) query.$or = [{ name: new RegExp(search as string, 'i') }, { email: new RegExp(search as string, 'i') }];
    if (role) query.role = role;

    const [users, total] = await Promise.all([
      User.find(query).sort({ createdAt: -1 }).skip((+page - 1) * +limit).limit(+limit),
      User.countDocuments(query),
    ]);

    res.json({ success: true, data: { users }, pagination: { page: +page, limit: +limit, total, totalPages: Math.ceil(total / +limit) } });
  } catch (err) { next(err); }
});

router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const { role } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }
    res.json({ success: true, data: { user }, message: 'Role updated' });
  } catch (err) { next(err); }
});

router.patch('/users/:id/toggle-active', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) { res.status(404).json({ success: false, message: 'User not found' }); return; }
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, data: { user }, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
  } catch (err) { next(err); }
});

router.get('/scans', async (_req, res, next) => {
  try {
    const scans = await Scan.find()
      .populate('project', 'name')
      .populate('initiatedBy', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ success: true, data: { scans } });
  } catch (err) { next(err); }
});

export default router;
