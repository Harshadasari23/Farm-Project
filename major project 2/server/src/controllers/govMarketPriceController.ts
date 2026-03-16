import { Request, Response } from 'express';
import { prisma } from '../server';
import { fetchAndUpdateGovPrices } from '../services/govMarketPriceService';

export const fetchAllPrices = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.max(1, parseInt(req.query.limit as string) || 20);
    const skip = (page - 1) * limit;

    const [prices, total] = await Promise.all([
      prisma.governmentMarketPrice.findMany({
        orderBy: [{ arrival_date: 'desc' }, { updated_at: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.governmentMarketPrice.count(),
    ]);

    res.json({
      prices,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error('Error fetching all gov prices:', error);
    res.status(500).json({ message: 'Error fetching records', error: error.message });
  }
};

export const filterPrices = async (req: Request, res: Response) => {
  try {
    const { commodity, state, market, page = '1', limit = '20' } = req.query;

    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.max(1, parseInt(limit as string));
    const skip = (pageNum - 1) * limitNum;

    const filters: any = {};

    if (commodity && typeof commodity === 'string') {
      filters.commodity = { contains: commodity, mode: 'insensitive' };
    }
    if (state && typeof state === 'string') {
      filters.state = { contains: state, mode: 'insensitive' };
    }
    if (market && typeof market === 'string') {
      filters.market = { contains: market, mode: 'insensitive' };
    }

    const [prices, total] = await Promise.all([
      prisma.governmentMarketPrice.findMany({
        where: filters,
        orderBy: [{ arrival_date: 'desc' }, { updated_at: 'desc' }],
        skip,
        take: limitNum,
      }),
      prisma.governmentMarketPrice.count({ where: filters }),
    ]);

    res.json({
      prices,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    console.error('Error filtering gov prices:', error);
    res.status(500).json({ message: 'Error filtering records', error: error.message });
  }
};

export const manualUpdate = async (req: Request, res: Response) => {
  try {
    const result = await fetchAndUpdateGovPrices();
    if (result && result.success) {
      res.json({ message: 'Prices updated successfully', result });
    } else {
      res.status(500).json({ message: 'Failed to update prices', result });
    }
  } catch (error: any) {
    console.error('Error manual update gov prices:', error);
    res.status(500).json({ message: 'Error updating records', error: error.message });
  }
};

export const getFilterOptions = async (req: Request, res: Response) => {
  try {
    const [commodities, states, markets] = await Promise.all([
      prisma.governmentMarketPrice.findMany({ select: { commodity: true }, distinct: ['commodity'] }),
      prisma.governmentMarketPrice.findMany({ select: { state: true }, distinct: ['state'] }),
      prisma.governmentMarketPrice.findMany({ select: { market: true }, distinct: ['market'] }),
    ]);

    res.json({
      commodities: commodities.map(c => c.commodity).filter(Boolean).sort(),
      states: states.map(s => s.state).filter(Boolean).sort(),
      markets: markets.map(m => m.market).filter(Boolean).sort(),
    });
  } catch (error: any) {
    console.error('Error fetching filter options:', error);
    res.status(500).json({ message: 'Error fetching filter options', error: error.message });
  }
};
