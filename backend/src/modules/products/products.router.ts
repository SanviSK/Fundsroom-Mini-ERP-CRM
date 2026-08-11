import { Router } from 'express';
import {
  createProduct,
  listProducts,
  getProductById,
  updateProduct,
  recordStockMovement,
} from './products.controller';
import { requireRole } from '../../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// Retrieve product listings and profile information (All authenticated users)
router.get('/', listProducts);
router.get('/:id', getProductById);

// Create, edit, and record stock movements (ADMIN & WAREHOUSE only)
router.post('/', requireRole(Role.ADMIN, Role.WAREHOUSE), createProduct);
router.put('/:id', requireRole(Role.ADMIN, Role.WAREHOUSE), updateProduct);
router.post('/:id/stock-movement', requireRole(Role.ADMIN, Role.WAREHOUSE), recordStockMovement);

export default router;
