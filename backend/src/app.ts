import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRouter from './modules/auth/auth.router';
import customersRouter from './modules/customers/customers.router';
import productsRouter from './modules/products/products.router';
import challansRouter from './modules/challans/challans.router';
import { requireAuth } from './middleware/auth';
import { AppError } from './utils/errors';

dotenv.config();

const app = express();

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRouter);
app.use('/api/customers', requireAuth, customersRouter);
app.use('/api/products', requireAuth, productsRouter);
app.use('/api/challans', requireAuth, challansRouter);

// Health check endpoint
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({ status: 'ok', timestamp: new Date() });
});

// 404 Route handler
app.use((_req: Request, res: Response, _next: NextFunction) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global Error Handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    });
  }

  // Handle Prisma or Zod unexpected errors
  console.error('Unhandled Server Error:', err);
  return res.status(500).json({
    status: 'error',
    message: 'Internal Server Error',
  });
});

export default app;
