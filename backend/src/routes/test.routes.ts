import { Router } from 'express';
import { geminiService } from '../services/gemini.service';

const router = Router();

router.get('/test-gemini', async (_req, res) => {
  try {
    const result = await geminiService.explainCode(
      'const x = 5;',
      'javascript'
    );

    res.json({
      success: true,
      result,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error,
    });
  }
});

export default router;