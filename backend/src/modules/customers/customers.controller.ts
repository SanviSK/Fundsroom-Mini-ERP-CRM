import { Response, NextFunction } from 'express';
import { PrismaClient, CustomerType, CustomerStatus } from '@prisma/client';
import { z } from 'zod';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BadRequestError, NotFoundError } from '../../utils/errors';

const prisma = new PrismaClient();

// Customer Zod schemas
const customerValidationSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  mobile: z.string().min(10, 'Mobile number must be at least 10 characters'),
  email: z.string().email('Invalid email address format'),
  businessName: z.string().min(1, 'Business name is required'),
  gstNumber: z.string().nullable().optional(),
  customerType: z.nativeEnum(CustomerType, {
    errorMap: () => ({ message: 'Invalid customer type. Must be RETAIL, WHOLESALE, or DISTRIBUTOR' }),
  }),
  address: z.string().min(1, 'Address is required'),
  status: z.nativeEnum(CustomerStatus, {
    errorMap: () => ({ message: 'Invalid status. Must be LEAD, ACTIVE, or INACTIVE' }),
  }).default(CustomerStatus.LEAD),
  followUpDate: z.string().nullable().optional().transform((val) => {
    if (!val) return null;
    const date = new Date(val);
    if (isNaN(date.getTime())) return null;
    return date;
  }),
});

const noteValidationSchema = z.object({
  content: z.string().min(1, 'Note content cannot be empty'),
});

// 1. POST /api/customers - Create Customer
export const createCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const parseResult = customerValidationSchema.safeParse(req.body);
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

    const customer = await prisma.customer.create({
      data: {
        ...parseResult.data,
        gstNumber: parseResult.data.gstNumber || null,
      },
    });

    res.status(201).json(customer);
  } catch (error) {
    next(error);
  }
};

// 2. GET /api/customers - List Customers (Pagination, Search, Filter)
export const listCustomers = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = (req.query.search as string) || '';
    const status = req.query.status as CustomerStatus;
    const customerType = req.query.customerType as CustomerType;

    const skip = (page - 1) * limit;

    // Build Prisma query filters
    const whereClause: any = {};

    // Filter by type & status if provided
    if (status && Object.values(CustomerStatus).includes(status)) {
      whereClause.status = status;
    }
    if (customerType && Object.values(CustomerType).includes(customerType)) {
      whereClause.customerType = customerType;
    }

    // Search logic (name, mobile, email, businessName)
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { mobile: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { businessName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, data] = await prisma.$transaction([
      prisma.customer.count({ where: whereClause }),
      prisma.customer.findMany({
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

// 3. GET /api/customers/:id - Retrieve Customer Detail with Notes
export const getCustomerById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const customer = await prisma.customer.findUnique({
      where: { id },
      include: {
        notes: {
          orderBy: { createdAt: 'desc' },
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

    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    res.status(200).json(customer);
  } catch (error) {
    next(error);
  }
};

// 4. PUT /api/customers/:id - Update Customer Details
export const updateCustomer = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    // Check customer existence
    const existing = await prisma.customer.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError('Customer not found');
    }

    const parseResult = customerValidationSchema.safeParse(req.body);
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

    const updatedCustomer = await prisma.customer.update({
      where: { id },
      data: {
        ...parseResult.data,
        gstNumber: parseResult.data.gstNumber || null,
      },
    });

    res.status(200).json(updatedCustomer);
  } catch (error) {
    next(error);
  }
};

// 5. POST /api/customers/:id/notes - Add follow-up note
export const addCustomerNote = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new BadRequestError('User authentication context missing');
    }

    // Verify customer exists
    const customer = await prisma.customer.findUnique({ where: { id } });
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }

    const parseResult = noteValidationSchema.safeParse(req.body);
    if (!parseResult.success) {
      const errorMsg = parseResult.error.errors.map((e) => e.message).join(', ');
      throw new BadRequestError(errorMsg);
    }

    const note = await prisma.customerNote.create({
      data: {
        content: parseResult.data.content,
        customerId: id,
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

    res.status(201).json(note);
  } catch (error) {
    next(error);
  }
};
