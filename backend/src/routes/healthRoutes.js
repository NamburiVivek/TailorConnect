import { Router } from 'express';
import { env } from '../config/env.js';
import { isFirebaseAdminReady } from '../config/firebaseAdmin.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();

router.get('/', (_req, res) => {
  return sendSuccess(
    res,
    {
      service: 'shape-backend',
      status: 'healthy',
      environment: env.nodeEnv,
      firebaseProjectId: env.firebase.projectId,
      firebaseAdminReady: isFirebaseAdminReady(),
      timestamp: new Date().toISOString(),
    },
    'SHAPE backend is running'
  );
});

export default router;
