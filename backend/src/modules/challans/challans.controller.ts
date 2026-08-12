import { Response, NextFunction } from 'express';
import { PrismaClient, ChallanStatus } from '@prisma/client';
import { z } from 'zod';
import PDFDocument from 'pdfkit';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BadRequestError, NotFoundError } from '../../utils/errors';

const prisma = new PrismaClient();

// Types for items stored in JSON
interface ChallanItemSnapshot {
  productId: string;
  productName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
}

// Validation schemas
const createChallanSchema = z.object({
  customerId: z.string().uuid('Invalid Customer ID'),
  items: z.array(
    z.object({
      productId: z.string().uuid('Invalid Product ID'),
      quantity: z.number().int().positive('Quantity must be a positive integer'),
    })
  ).nonempty('At least one item is required'),
});

// 1. POST /api/challans - Create Challan (DRAFT)
export const createChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestError('User authentication context missing');
    }

    const parseResult = createChallanSchema.safeParse(req.body);
    if (!parseResult.success) {
      const fieldErrors: Record<string, string> = {};
      parseResult.error.errors.forEach((err) => {
        if (err.path.length > 0) {
          fieldErrors[err.path[0]] = err.message;
        }
      });
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: fieldErrors,
      });
      return;
    }

    const { customerId, items } = parseResult.data;

    // Verify customer exists
    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // Verify all products exist and build snapshots (read-only verification before locks)
    const productIds = items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const productsMap = new Map(products.map((p) => [p.id, p]));
    const snapshots: ChallanItemSnapshot[] = [];

    for (const item of items) {
      const product = productsMap.get(item.productId);
      if (!product) {
        throw new NotFoundError(`Product not found for ID: ${item.productId}`);
      }
      snapshots.push({
        productId: item.productId,
        productName: product.name,
        sku: product.sku,
        unitPrice: product.unitPrice,
        quantity: item.quantity,
      });
    }

    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

    // Save challan inside a transaction with locking number generation
    const challan = await prisma.$transaction(async (tx) => {
      const currentYear = new Date().getFullYear();
      const prefix = `CH-${currentYear}-`;

      // Serialize ALL challan-number generation for this year's prefix,
      // even when no rows exist yet. Transaction-scoped, auto-releases on commit/rollback.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${prefix}))`;

      const lastChallan = await tx.$queryRaw<Array<{ challanNumber: string }>>`
        SELECT "challanNumber" FROM "Challan"
        WHERE "challanNumber" LIKE ${prefix + '%'}
        ORDER BY "challanNumber" DESC
        LIMIT 1
      `;

      let nextNumber = `${prefix}0001`;
      if (lastChallan && lastChallan.length > 0) {
        const parts = lastChallan[0].challanNumber.split('-');
        const seq = parseInt(parts[2], 10) + 1;
        nextNumber = `${prefix}${String(seq).padStart(4, '0')}`;
      }

      return await tx.challan.create({
        data: {
          challanNumber: nextNumber,
          customerId,
          items: snapshots as any,
          totalQuantity,
          status: ChallanStatus.DRAFT,
          createdBy: userId,
        },
      });
    });

    res.status(201).json(challan);
  } catch (error) {
    next(error);
  }
};

// 2. GET /api/challans - List Challans (Pagination, Search, Filter)
export const listChallans = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const status = req.query.status as ChallanStatus;
    const customerId = req.query.customerId as string;

    const skip = (page - 1) * limit;

    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { challanNumber: { contains: search, mode: 'insensitive' } },
        {
          customer: {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { businessName: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    if (status && Object.values(ChallanStatus).includes(status)) {
      whereClause.status = status;
    }

    if (customerId) {
      whereClause.customerId = customerId;
    }

    const [total, data] = await prisma.$transaction([
      prisma.challan.count({ where: whereClause }),
      prisma.challan.findMany({
        where: whereClause,
        include: {
          customer: {
            select: {
              name: true,
              businessName: true,
            },
          },
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.status(200).json({
      data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// 3. GET /api/challans/:id - Retrieve Challan Detail
export const getChallanById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const challan = await prisma.challan.findUnique({
      where: { id },
      include: {
        customer: true,
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!challan) {
      throw new NotFoundError('Challan not found');
    }

    res.status(200).json(challan);
  } catch (error) {
    next(error);
  }
};

// 4. PUT /api/challans/:id - Update Challan (DRAFT only)
export const updateChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    // Check existence
    const existing = await prisma.challan.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Challan not found');
    }

    // Verify DRAFT status
    if (existing.status !== ChallanStatus.DRAFT) {
      res.status(400).json({
        success: false,
        message: `Only DRAFT challans can be edited. This challan is currently ${existing.status}.`,
      });
      return;
    }

    const parseResult = createChallanSchema.safeParse(req.body);
    if (!parseResult.success) {
      const fieldErrors: Record<string, string> = {};
      parseResult.error.errors.forEach((err) => {
        if (err.path.length > 0) {
          fieldErrors[err.path[0]] = err.message;
        }
      });
      res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: fieldErrors,
      });
      return;
    }

    const { customerId, items } = parseResult.data;

    // Verify customer exists
    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    // Verify and re-snapshot products
    const productIds = items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const productsMap = new Map(products.map((p) => [p.id, p]));
    const snapshots: ChallanItemSnapshot[] = [];

    for (const item of items) {
      const product = productsMap.get(item.productId);
      if (!product) {
        throw new NotFoundError(`Product not found for ID: ${item.productId}`);
      }
      snapshots.push({
        productId: item.productId,
        productName: product.name,
        sku: product.sku,
        unitPrice: product.unitPrice,
        quantity: item.quantity,
      });
    }

    const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

    const updated = await prisma.challan.update({
      where: { id },
      data: {
        customerId,
        items: snapshots as any,
        totalQuantity,
      },
    });

    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
};

// 5. POST /api/challans/:id/confirm - Confirm Challan (Stock deduction)
export const confirmChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new BadRequestError('User authentication context missing');
    }

    const challan = await prisma.challan.findUnique({ where: { id } });
    if (!challan) {
      throw new NotFoundError('Challan not found');
    }

    if (challan.status !== ChallanStatus.DRAFT) {
      res.status(400).json({
        success: false,
        message: `Only DRAFT challans can be confirmed. This challan is ${challan.status}.`,
      });
      return;
    }

    const items = challan.items as unknown as ChallanItemSnapshot[];

    // Process all product stock updates inside a single transactional block
    const result = await prisma.$transaction(async (tx) => {
      // Loop over snapshot items and deduct stock using atomic conditional updateMany checks
      for (const item of items) {
        const updateResult = await tx.product.updateMany({
          where: {
            id: item.productId,
            currentStock: { gte: item.quantity },
          },
          data: {
            currentStock: { decrement: item.quantity },
          },
        });

        // Insufficient stock checks
        if (updateResult.count === 0) {
          const currentProd = await tx.product.findUnique({
            where: { id: item.productId },
            select: { currentStock: true },
          });
          throw new BadRequestError(
            `Insufficient stock for SKU ${item.sku}: only ${currentProd?.currentStock || 0} units available, ${item.quantity} requested`
          );
        }
      }

      // Log outbound audit movements for each item
      const movements = [];
      for (const item of items) {
        const movement = await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantityChanged: item.quantity,
            movementType: 'OUT',
            reason: `Challan ${challan.challanNumber} confirmed`,
            createdBy: userId,
          },
        });
        movements.push(movement);
      }

      // Update status to CONFIRMED
      const confirmedChallan = await tx.challan.update({
        where: { id },
        data: {
          status: ChallanStatus.CONFIRMED,
        },
      });

      return { challan: confirmedChallan, movements };
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// 6. POST /api/challans/:id/cancel - Cancel Challan (Stock reversal compensation if CONFIRMED)
export const cancelChallan = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new BadRequestError('User authentication context missing');
    }

    const challan = await prisma.challan.findUnique({ where: { id } });
    if (!challan) {
      throw new NotFoundError('Challan not found');
    }

    if (challan.status === ChallanStatus.CANCELLED) {
      res.status(400).json({
        success: false,
        message: 'This challan is already cancelled.',
      });
      return;
    }

    const items = challan.items as unknown as ChallanItemSnapshot[];

    // If DRAFT, simply flip status without stock changes
    if (challan.status === ChallanStatus.DRAFT) {
      const cancelled = await prisma.challan.update({
        where: { id },
        data: { status: ChallanStatus.CANCELLED },
      });
      res.status(200).json({ challan: cancelled, movements: [] });
      return;
    }

    // If CONFIRMED, reverse the deductions inside an atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      // Loop over items and return stock
      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            currentStock: { increment: item.quantity },
          },
        });
      }

      // Log inbound reversing movements for each item
      const movements = [];
      for (const item of items) {
        const movement = await tx.stockMovement.create({
          data: {
            productId: item.productId,
            quantityChanged: item.quantity,
            movementType: 'IN',
            reason: `Challan ${challan.challanNumber} cancelled — stock reversed`,
            createdBy: userId,
          },
        });
        movements.push(movement);
      }

      // Update status to CANCELLED
      const cancelledChallan = await tx.challan.update({
        where: { id },
        data: {
          status: ChallanStatus.CANCELLED,
        },
      });

      return { challan: cancelledChallan, movements };
    });

    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
};

// 7. GET /api/challans/:id/invoice - Export Challan as PDF Invoice
export const exportInvoicePdf = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const challan = await prisma.challan.findUnique({
      where: { id },
      include: {
        customer: true,
        creator: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    if (!challan) {
      throw new NotFoundError('Challan not found');
    }

    if (challan.status !== ChallanStatus.CONFIRMED) {
      res.status(400).json({
        success: false,
        message: 'Invoice can only be generated for confirmed challans',
      });
      return;
    }

    const items = challan.items as unknown as ChallanItemSnapshot[];

    // Set download headers
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${challan.challanNumber}.pdf`);
    res.setHeader('Content-Type', 'application/pdf');

    // Create PDF Document on the fly
    const doc = new PDFDocument({ margin: 50 });

    // Stream PDF directly to Express response
    doc.pipe(res);

    // --- PDF Design ---
    // Title / Header
    doc.fillColor('#7c3aed').font('Helvetica-Bold').fontSize(24).text('FUNDSROOM ERP', 50, 50);
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(14).text('SALES INVOICE', 50, 80);

    // Horizontal Rule
    doc.moveTo(50, 105).lineTo(550, 105).strokeColor('#e2e8f0').lineWidth(1.5).stroke();

    // Invoice Metadata
    doc.fillColor('#334155').font('Helvetica').fontSize(10);
    doc.text(`Invoice No: ${challan.challanNumber}`, 50, 125);
    doc.text(`Date: ${new Date(challan.createdAt).toLocaleDateString()}`, 50, 140);
    doc.text(`Status: ${challan.status}`, 50, 155);

    // Customer Details
    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(12).text('BILL TO:', 320, 125);
    doc.fillColor('#334155').font('Helvetica').fontSize(10);
    doc.text(challan.customer.name, 320, 140);
    if (challan.customer.businessName) {
      doc.text(challan.customer.businessName, 320, 155);
    }
    doc.text(`Mobile: ${challan.customer.mobile}`, 320, 170);
    doc.text(`Address: ${challan.customer.address}`, 320, 185);

    // Horizontal Rule
    doc.moveTo(50, 240).lineTo(550, 240).strokeColor('#cbd5e1').lineWidth(1).stroke();

    // Table Header
    let y = 260;
    doc.fillColor('#475569').font('Helvetica-Bold').fontSize(10);
    doc.text('Product Details', 50, y);
    doc.text('SKU', 250, y);
    doc.text('Qty', 350, y, { width: 40, align: 'center' });
    doc.text('Unit Price', 400, y, { width: 60, align: 'right' });
    doc.text('Total', 480, y, { width: 70, align: 'right' });

    // Header line
    doc.moveTo(50, y + 15).lineTo(550, y + 15).strokeColor('#e2e8f0').lineWidth(0.8).stroke();
    y += 25;

    // Table Body
    doc.font('Helvetica').fontSize(9).fillColor('#334155');
    let grandTotal = 0;

    for (const item of items) {
      const lineTotal = item.unitPrice * item.quantity;
      grandTotal += lineTotal;

      doc.text(item.productName, 50, y);
      doc.text(item.sku, 250, y);
      doc.text(item.quantity.toString(), 350, y, { width: 40, align: 'center' });
      doc.text(`$${item.unitPrice.toFixed(2)}`, 400, y, { width: 60, align: 'right' });
      doc.text(`$${lineTotal.toFixed(2)}`, 480, y, { width: 70, align: 'right' });

      doc.moveTo(50, y + 15).lineTo(550, y + 15).strokeColor('#f1f5f9').lineWidth(0.5).stroke();
      y += 25;
    }

    // Table Footer / Totals
    y += 10;
    doc.fillColor('#1e293b').font('Helvetica-Bold').fontSize(10);
    doc.text('Total Quantity:', 320, y);
    doc.text(`${challan.totalQuantity} units`, 420, y, { width: 130, align: 'right' });

    y += 18;
    doc.text('Total Value (USD):', 320, y);
    doc.text(`$${grandTotal.toFixed(2)}`, 420, y, { width: 130, align: 'right' });

    // Footer note
    doc.fillColor('#94a3b8').font('Helvetica-Oblique').fontSize(8);
    doc.text('Thank you for your business. For inventory support, email ops@fundsroom.com.', 50, 700, { align: 'center' });

    // Finalize PDF file
    doc.end();
  } catch (error) {
    next(error);
  }
};
