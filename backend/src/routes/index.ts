import { Router } from 'express';
import importRoutes from './importRoutes';
import { health } from '../controllers/healthController';

const router = Router();

router.get('/health', health);
router.use('/import', importRoutes);

export default router;
