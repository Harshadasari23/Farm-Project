import express from 'express';
import { fetchAllPrices, filterPrices, manualUpdate, getFilterOptions } from '../controllers/govMarketPriceController';

const router = express.Router();

// GET /api/gov-market-prices
router.get('/', fetchAllPrices);

// GET /api/gov-market-prices/filter
router.get('/filter', filterPrices);

// GET /api/gov-market-prices/filters/options
router.get('/filters/options', getFilterOptions);

// POST /api/gov-market-prices/update (In real scenario, might want to guard this with Auth for Admin only)
router.post('/update', manualUpdate);

export default router;
