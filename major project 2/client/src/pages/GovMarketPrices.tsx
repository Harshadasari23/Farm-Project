import { useState, useEffect } from 'react';
import axios from 'axios';
import { GovMarketFilter } from '../components/GovMarketFilter';
import { GovMarketPriceTable } from '../components/GovMarketPriceTable';

export const GovMarketPrices = () => {
  const [prices, setPrices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(20);

  // Filters
  const [commodity, setCommodity] = useState('');
  const [state, setState] = useState('');
  const [market, setMarket] = useState('');

  const fetchPrices = async (currentPage = 1, filters = { commodity: '', state: '', market: '' }) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await axios.get('/api/gov-market-prices/filter', {
        params: {
          page: currentPage,
          limit,
          commodity: filters.commodity || commodity,
          state: filters.state || state,
          market: filters.market || market
        }
      });
      setPrices(response.data.prices || []);
      setTotalPages(response.data.pagination?.totalPages || 1);
    } catch (error) {
      console.error('[GovMarketPrices] Error fetching government market prices:', error);
      setError('Failed to load prices. Please try again.');
      setPrices([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices(page, { commodity, state, market });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleFilter = () => {
    if (page === 1) {
      fetchPrices(1, { commodity, state, market });
    } else {
      setPage(1); // Changing page will trigger useEffect
    }
  };

  const handleReset = () => {
    setCommodity('');
    setState('');
    setMarket('');
    if (page === 1) {
      // Need to fetch without filters immediately if already on page 1
      fetchPrices(1, { commodity: '', state: '', market: '' });
    } else {
      setPage(1);
    }
  };

  const handleManualUpdate = async () => {
    setIsUpdating(true);
    try {
      console.log('[GovMarketPrices] Triggering manual update...');
      await axios.post('/api/gov-market-prices/update');
      console.log('[GovMarketPrices] Update successful, refetching data...');
      // Refetch after successful update
      setPage(1);
      fetchPrices(1, { commodity: '', state: '', market: '' });
    } catch (error) {
      console.error('[GovMarketPrices] Error updating prices manually:', error);
      alert('Failed to update prices from the government API. Check console for details.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Government Market Prices</h1>
          <p className="text-gray-600 mt-1">Compare official government mandi prices before selling</p>
        </div>
        <button
          onClick={handleManualUpdate}
          disabled={isUpdating}
          className="btn btn-secondary flex items-center gap-2"
        >
          {isUpdating ? (
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
          ) : (
             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
          )}
          {isUpdating ? 'Updating...' : 'Sync Latest'}
        </button>
      </div>

      {error && (
        <div className="card bg-red-50 border border-red-200 text-red-800 p-4 rounded">
          <p className="font-medium">{error}</p>
        </div>
      )}

      <GovMarketFilter
        commodity={commodity}
        setCommodity={setCommodity}
        state={state}
        setState={setState}
        market={market}
        setMarket={setMarket}
        onFilter={handleFilter}
        onReset={handleReset}
      />

      <GovMarketPriceTable
        prices={prices}
        isLoading={isLoading}
        page={page}
        totalPages={totalPages}
        onPageChange={(newPage) => setPage(newPage)}
      />
    </div>
  );
};

export default GovMarketPrices;
