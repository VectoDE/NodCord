import { Router } from 'express';

import { issueApiKey } from '@/api/controllers/apiKeyIssue.controller';
import controller from '@/api/controllers/apiKey.controller';
import { createCrudRouter } from '@/api/shared/crud.factory';

const router = Router();

// Dedicated issuance flow: the generic CRUD create stays disabled because a
// key has to be generated and shown exactly once.
router.post('/issue', issueApiKey);
router.use(createCrudRouter(controller));

export default router;
