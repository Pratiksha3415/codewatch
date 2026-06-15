// repository.routes.ts
import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { AppError } from '../utils/AppError';
import axios from 'axios';
import { Repository, Project } from '../models';

const router = Router();
router.use(authenticate);

router.get('/github/repos', async (req: any, res, next) => {
  try {
    const token = req.user.githubAccessToken;
    if (!token) throw new AppError('GitHub account not connected', 400);

    const { data } = await axios.get('https://api.github.com/user/repos', {
      headers: { Authorization: `token ${token}` },
      params: { per_page: 50, sort: 'updated' },
    });

    res.json({ success: true, data: { repos: data } });
  } catch (err) { next(err); }
});

router.get('/github/repos/:owner/:repo/branches', async (req: any, res, next) => {
  try {
    const { owner, repo } = req.params;
    const token = req.user.githubAccessToken;
    if (!token) throw new AppError('GitHub account not connected', 400);

    const { data } = await axios.get(`https://api.github.com/repos/${owner}/${repo}/branches`, {
      headers: { Authorization: `token ${token}` },
    });

    res.json({ success: true, data: { branches: data.map((b: any) => b.name) } });
  } catch (err) { next(err); }
});

router.post('/connect', async (req: any, res, next) => {
  try {
    const { projectId, githubRepo } = req.body;
    const existing = await Repository.findOne({ githubRepoId: String(githubRepo.id) });
    if (existing) {
      res.json({ success: true, data: { repository: existing }, message: 'Already connected' });
      return;
    }

    const repository = await Repository.create({
      project: projectId,
      owner: req.user._id,
      githubRepoId: String(githubRepo.id),
      name: githubRepo.name,
      fullName: githubRepo.full_name,
      description: githubRepo.description,
      url: githubRepo.html_url,
      cloneUrl: githubRepo.clone_url,
      defaultBranch: githubRepo.default_branch || 'main',
      isPrivate: githubRepo.private,
      language: githubRepo.language,
    });

    await Project.findByIdAndUpdate(projectId, {
      githubRepoId: String(githubRepo.id),
      repositoryUrl: githubRepo.html_url,
      defaultBranch: githubRepo.default_branch,
    });

    res.status(201).json({ success: true, data: { repository } });
  } catch (err) { next(err); }
});

export default router;
