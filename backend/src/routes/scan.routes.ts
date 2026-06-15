import { Router } from 'express';
import * as ScanController from '../controllers/scan.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

router.post('/upload', ScanController.upload.single('file'), ScanController.uploadAndScan);
router.get('/', ScanController.getScans);
router.get('/:id', ScanController.getScan);
router.patch('/issues/:issueId/resolve', ScanController.resolveIssue);

export default router;
