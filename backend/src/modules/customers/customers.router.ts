import { Router } from 'express';
import {
  createCustomer,
  listCustomers,
  getCustomerById,
  updateCustomer,
  addCustomerNote,
} from './customers.controller';
import { requireRole } from '../../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// Retrieve customer list and detail (All authenticated users)
router.get('/', listCustomers);
router.get('/:id', getCustomerById);

// Create, edit, and append follow-up notes (ADMIN & SALES only)
router.post('/', requireRole(Role.ADMIN, Role.SALES), createCustomer);
router.put('/:id', requireRole(Role.ADMIN, Role.SALES), updateCustomer);
router.post('/:id/notes', requireRole(Role.ADMIN, Role.SALES), addCustomerNote);

export default router;
