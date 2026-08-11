import { Response, NextFunction } from 'express';
import { PrismaClient, Product, Prisma } from '@prisma/client';
import { z } from 'zod';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BadRequestError, NotFoundError } from '../../utils/errors';

const prisma = new PrismaClient();

// Product Zod schemas
const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  sku: z.string().min(1, 'SKU is required'),
  category: z.string().min(1, 'Category is required'),
  unitPrice: z.number().positive('Unit price must be a positive number'),
  currentStock: z.number().int().nonnegative('Current stock must be a non-negative integer').default(0),
  minStockAlert: z.number().int().nonnegative('Minimum stock alert must be a non-negative integer').default(10),
  location: z.string().min(1, 'Location is required'),
});

const updateProductSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.string().min(1, 'Category is required'),
  unitPrice: z.number().positive('Unit price must be a positive number'),
  minStockAlert: z.number().int().nonnegative('Minimum stock alert must be a non-negative integer'),
  location: z.string().min(1, 'Location is required'),
});

const stockMovementSchema = z.object({
  quantityChanged: z.number().int().positive('Quantity must be a positive integer'),
  movementType: z.enum(['IN', 'OUT'], {
    errorMap: () => ({ message: 'Movement type must be IN or OUT' }),
  }),
  reason: z.string().min(1, 'Reason is required'),
});

// 1. POST /api/products - Create Product
export const createProduct = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestError('User authentication context missing');
    }

    const parseResult = createProductSchema.safeParse(req.body);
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

    const { name, sku, category, unitPrice, currentStock, minStockAlert, location } = parseResult.data;

    // Check SKU uniqueness
    const existingProduct = await prisma.product.findUnique({ where: { sku } });
    if (existingProduct) {
      res.status(409).json({
        success: false,
        message: `Product SKU '${sku}' already exists. Please use a unique SKU.`,
      });
      return;
    }

    // Single transaction for creating product + optional initial stock movement
    const product = await prisma.$transaction(async (tx) => {
      const newProduct = await tx.product.create({
        data: {
          name,
          sku,
          category,
          unitPrice,
          currentStock,
          minStockAlert,
          location,
        },
      });

      if (currentStock > 0) {
        await tx.stockMovement.create({
          data: {
            productId: newProduct.id,
            quantityChanged: currentStock,
            movementType: 'IN',
            reason: 'Initial stock',
            createdBy: userId,
          },
        });
      }

      return newProduct;
    });

    res.status(201).json(product);
  } catch (error) {
    next(error);
  }
};

// 2. GET /api/products - List Products (Pagination, Search, Category, LowStock)
export const listProducts = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const category = (req.query.category as string) || '';
    const lowStock = req.query.lowStock === 'true';

    const skip = (page - 1) * limit;

    // Handle lowStock with parametrized query using Prisma.sql to prevent SQL injections
    if (lowStock) {
      const searchPattern = `%${search}%`;
      const categoryFilter = category ? Prisma.sql`AND "category" = ${category}` : Prisma.empty;

      const countResult = await prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*)::bigint as count FROM "Product"
        WHERE "currentStock" < "minStockAlert"
        AND ("name" ILIKE ${searchPattern} OR "sku" ILIKE ${searchPattern})
        ${categoryFilter}
      `;
      const total = Number(countResult[0]?.count || 0);

      const data = await prisma.$queryRaw<Product[]>`
        SELECT * FROM "Product"
        WHERE "currentStock" < "minStockAlert"
        AND ("name" ILIKE ${searchPattern} OR "sku" ILIKE ${searchPattern})
        ${categoryFilter}
        ORDER BY "createdAt" DESC
        LIMIT ${limit} OFFSET ${skip}
      `;

      res.status(200).json({
        data,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      });
      return;
    }

    // Normal query using standard Prisma client
    const whereClause: any = {};

    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (category) {
      whereClause.category = category;
    }

    const [total, data] = await prisma.$transaction([
      prisma.product.count({ where: whereClause }),
      prisma.product.findMany({
        where: whereClause,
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

// 3. GET /api/products/:id - Product Detail with Stock Movements
export const getProductById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        stockMovements: {
          orderBy: { timestamp: 'desc' },
          include: {
            creator: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundError('Product not found');
    }

    res.status(200).json(product);
  } catch (error) {
    next(error);
  }
};

// 4. PUT /api/products/:id - Update Product
export const updateProduct = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    // Check product existence
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Product not found');
    }

    // Explicitly reject currentStock edits attempts
    if ('currentStock' in req.body) {
      res.status(400).json({
        success: false,
        message: 'Stock cannot be edited directly — use the stock-movement endpoint',
      });
      return;
    }

    const parseResult = updateProductSchema.safeParse(req.body);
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

    const updatedProduct = await prisma.product.update({
      where: { id },
      data: parseResult.data,
    });

    res.status(200).json(updatedProduct);
  } catch (error) {
    next(error);
  }
};

// 5. POST /api/products/:id/stock-movement - Record Stock Movement
export const recordStockMovement = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id: productId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new BadRequestError('User authentication context missing');
    }

    // Verify product exists
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      throw new NotFoundError('Product not found');
    }

    const parseResult = stockMovementSchema.safeParse(req.body);
    if (!parseResult.success) {
      const errorMsg = parseResult.error.errors.map((e) => e.message).join(', ');
      throw new BadRequestError(errorMsg);
    }

    const { quantityChanged, movementType, reason } = parseResult.data;

    const result = await prisma.$transaction(async (tx) => {
      if (movementType === 'OUT') {
        // Concurrency-safe: Subtract with a conditional check where stock >= quantityChanged
        const updateResult = await tx.product.updateMany({
          where: {
            id: productId,
            currentStock: { gte: quantityChanged },
          },
          data: {
            currentStock: { decrement: quantityChanged },
          },
        });

        // If no rows updated, it means stock fell below quantityChanged during concurrent access
        if (updateResult.count === 0) {
          // Fetch current stock to display a detailed error message
          const currentProd = await tx.product.findUnique({
            where: { id: productId },
            select: { currentStock: true },
          });
          throw new BadRequestError(
            `Insufficient stock: only ${currentProd?.currentStock || 0} units available, ${quantityChanged} requested`
          );
        }
      } else {
        // IN movement: increment stock
        await tx.product.update({
          where: { id: productId },
          data: {
            currentStock: { increment: quantityChanged },
          },
        });
      }

      // Record movement row
      const movement = await tx.stockMovement.create({
        data: {
          productId,
          quantityChanged,
          movementType,
          reason,
          createdBy: userId,
        },
        include: {
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      });

      // Fetch the updated product inside transaction
      const updatedProduct = await tx.product.findUnique({
        where: { id: productId },
      });

      return { product: updatedProduct, movement };
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};
