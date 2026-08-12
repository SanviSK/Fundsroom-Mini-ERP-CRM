import { Router } from 'express';
import {
  createChallan,
  listChallans,
  getChallanById,
  updateChallan,
  confirmChallan,
  cancelChallan,
  exportInvoicePdf,
} from './challans.controller';
import { requireRole } from '../../middleware/auth';
import { Role } from '@prisma/client';

const router = Router();

// Retrieve challan listings and ledger details (All authenticated users)
router.get('/', listChallans);
router.get('/:id', getChallanById);
router.get('/:id/invoice', exportInvoicePdf);

// Create, edit, confirm, and cancel operations (ADMIN & SALES only)
router.post('/', requireRole(Role.ADMIN, Role.SALES), createChallan);
router.put('/:id', requireRole(Role.ADMIN, Role.SALES), updateChallan);
router.post('/:id/confirm', requireRole(Role.ADMIN, Role.SALES), confirmChallan);
router.post('/:id/cancel', requireRole(Role.ADMIN, Role.SALES), cancelChallan);

export default router;
