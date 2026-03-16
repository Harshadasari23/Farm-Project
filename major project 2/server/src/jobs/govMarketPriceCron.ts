import cron from 'node-cron';
import { fetchAndUpdateGovPrices } from '../services/govMarketPriceService';

export const startGovMarketPriceScheduler = () => {
  // Run daily at 2 AM (02:00:00)
  cron.schedule('0 2 * * *', async () => {
    console.log('[CRON] Running daily government market prices update at 2 AM...');
    const result = await fetchAndUpdateGovPrices();
    console.log('[CRON] Update completed:', result);
  });
  console.log('[CRON] Government market price scheduler initialized (runs daily at 2 AM IST).');
};
