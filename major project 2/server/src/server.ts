import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth';
import contractRoutes from './routes/contracts';
import productRoutes from './routes/products';
import marketPriceRoutes from './routes/marketPrices';
import govMarketPriceRoutes from './routes/govMarketPrices';
import transactionRoutes from './routes/transactions';
import userRoutes from './routes/users';
import { startGovMarketPriceScheduler } from './jobs/govMarketPriceCron';
import { fetchAndUpdateGovPrices } from './services/govMarketPriceService';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Prisma Client
export const prisma = new PrismaClient();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Contract Farming API is running' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/products', productRoutes);
app.use('/api/market-prices', marketPriceRoutes);
app.use('/api/gov-market-prices', govMarketPriceRoutes);
app.use('/api/transactions', transactionRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Start server
app.listen(PORT, async () => {
  console.log(`Server is running on port ${PORT}`);
  
  // Initialize government market prices on startup
  console.log('[Bootstrap] Initializing government market prices...');
  const result = await fetchAndUpdateGovPrices();
  if (result.success) {
    console.log('[Bootstrap] Government market prices initialized successfully');
  } else {
    console.warn('[Bootstrap] Failed to initialize government market prices:', result.error);
  }
  
  // Start the government market price scheduler
  startGovMarketPriceScheduler();
});

// Graceful shutdown
process.on('beforeExit', async () => {
  await prisma.$disconnect();
});

