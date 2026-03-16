import axios from 'axios';
import { prisma } from '../server';

const GOV_API_KEY = process.env.DATA_GOV_API_KEY || 'api-key-here';
const API_URL = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`;

interface GovMarketRecord {
  commodity: string;
  market: string;
  district: string;
  state: string;
  min_price: string;
  max_price: string;
  modal_price: string;
  arrival_date: string;
}

export const fetchAndUpdateGovPrices = async () => {
  try {
    console.log('[GovMarketPriceService] Starting fetch from data.gov.in API...');
    console.log('[GovMarketPriceService] API URL:', API_URL);
    console.log('[GovMarketPriceService] Using API Key:', GOV_API_KEY?.substring(0, 10) + '...');
    
    // We fetch a batch. In production, we would use pagination.
    const response = await axios.get(API_URL, {
      params: {
        'api-key': GOV_API_KEY,
        format: 'json',
        limit: 1000, 
      },
      timeout: 30000
    });

    console.log('[GovMarketPriceService] API Response received. Status:', response.status);

    if (response.data && response.data.records && Array.isArray(response.data.records)) {
      const records: GovMarketRecord[] = response.data.records;
      console.log('[GovMarketPriceService] Total records from API:', records.length);
      
      let newInserts = 0;
      let updates = 0;
      let errors = 0;
      
      for (const record of records) {
        // Parse date from 'dd/mm/yyyy' to ISO date
        const [day, month, year] = record.arrival_date.split('/');
        const arrivalDate = new Date(`${year}-${month}-${day}T00:00:00.000Z`);
        
        // Skip invalid dates
        if (isNaN(arrivalDate.getTime())) {
          console.warn(`[GovMarketPriceService] Skipping invalid date: ${record.arrival_date}`);
          continue;
        }

        try {
          const result = await prisma.governmentMarketPrice.upsert({
            where: {
              commodity_market_arrival_date: {
                commodity: record.commodity,
                market: record.market,
                arrival_date: arrivalDate,
              }
            },
            update: {
              min_price: parseInt(record.min_price) || 0,
              max_price: parseInt(record.max_price) || 0,
              modal_price: parseInt(record.modal_price) || 0,
              district: record.district,
              state: record.state,
              updated_at: new Date()
            },
            create: {
              commodity: record.commodity,
              market: record.market,
              district: record.district,
              state: record.state,
              min_price: parseInt(record.min_price) || 0,
              max_price: parseInt(record.max_price) || 0,
              modal_price: parseInt(record.modal_price) || 0,
              arrival_date: arrivalDate
            }
          });
          
          // Check if this was an update or create
          if (result.updated_at > arrivalDate) {
            updates++;
          } else {
            newInserts++;
          }
        } catch (dbErr: any) {
          errors++;
          console.error(`[GovMarketPriceService] Error upserting record: ${record.commodity} - ${record.market}`, dbErr.message);
        }
      }
      
      const summary = `Successfully processed ${records.length} records (${newInserts} new, ${updates} updates, ${errors} errors).`;
      console.log(`[GovMarketPriceService] ${summary}`);
      return { success: true, processed: records.length, newInserts, updates, errors };
    } else {
      console.error('[GovMarketPriceService] Invalid API response structure:', response.data);
      return { success: false, error: 'Invalid API response structure' };
    }
  } catch (error: any) {
    console.error('[GovMarketPriceService] Failed to fetch/update government prices:', error.message);
    if (error.response) {
      console.error('[GovMarketPriceService] API Error Response:', error.response.status, error.response.data);
    }
    return { success: false, error: error.message };
  }
};
