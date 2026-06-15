import { Router } from 'express';
import { body } from 'express-validator';
import * as ProjectController from '../controllers/project.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.get('/dashboard', ProjectController.getDashboardStats);
router.get('/', ProjectController.getProjects);
router.post('/', [
  body('name').trim().notEmpty().isLength({ max: 100 }),
  body('language').isArray().notEmpty(),
], ProjectController.createProject);
router.get('/:id', ProjectController.getProject);
router.put('/:id', ProjectController.updateProject);
router.delete('/:id', ProjectController.deleteProject);
router.patch('/:id/archive', ProjectController.archiveProject);
router.get('/:id/stats', ProjectController.getProjectStats);

export default router;
