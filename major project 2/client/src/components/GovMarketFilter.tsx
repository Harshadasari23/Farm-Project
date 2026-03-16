import { useTranslation } from 'react-i18next';
import { useState, useEffect } from 'react';
import axios from 'axios';

interface GovMarketFilterProps {
  commodity: string;
  setCommodity: (val: string) => void;
  state: string;
  setState: (val: string) => void;
  market: string;
  setMarket: (val: string) => void;
  onFilter: () => void;
  onReset: () => void;
}

interface FilterOptions {
  commodities: string[];
  states: string[];
  markets: string[];
}

export const GovMarketFilter = ({
  commodity, setCommodity,
  state, setState,
  market, setMarket,
  onFilter, onReset
}: GovMarketFilterProps) => {
  const { t } = useTranslation();
  const [options, setOptions] = useState<FilterOptions>({ commodities: [], states: [], markets: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOptions = async () => {
      setIsLoading(true);
      setError(null);
      try {
        console.log('[GovMarketFilter] Fetching filter options...');
        const response = await axios.get('/api/gov-market-prices/filters/options');
        console.log('[GovMarketFilter] Filter options loaded:', response.data);
        setOptions(response.data);
      } catch (error) {
        console.error('[GovMarketFilter] Error fetching filter options:', error);
        setError('Failed to load filter options');
        setOptions({ commodities: [], states: [], markets: [] });
      } finally {
        setIsLoading(false);
      }
    };
    fetchOptions();
  }, []);

  return (
    <div className="card mb-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-4">{t('common.filter')}</h2>
      {error && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 text-yellow-800 rounded text-sm">
          {error}
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Commodity</label>
          <select
            value={commodity}
            onChange={(e) => setCommodity(e.target.value)}
            className="input w-full"
            disabled={isLoading}
          >
            <option value="">All Commodities ({options.commodities.length})</option>
            {options.commodities && options.commodities.length > 0 ? (
              options.commodities.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))
            ) : (
              <option disabled>No commodities available</option>
            )}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
          <select
            value={state}
            onChange={(e) => setState(e.target.value)}
            className="input w-full"
            disabled={isLoading}
          >
            <option value="">All States ({options.states.length})</option>
            {options.states && options.states.length > 0 ? (
              options.states.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))
            ) : (
              <option disabled>No states available</option>
            )}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Market</label>
          <select
            value={market}
            onChange={(e) => setMarket(e.target.value)}
            className="input w-full"
            disabled={isLoading}
          >
            <option value="">All Markets ({options.markets.length})</option>
            {options.markets && options.markets.length > 0 ? (
              options.markets.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))
            ) : (
              <option disabled>No markets available</option>
            )}
          </select>
        </div>
        <div className="flex items-end gap-2">
          <button onClick={onFilter} className="btn btn-primary flex-1">
            Search
          </button>
          <button onClick={onReset} className="btn btn-secondary flex-1">
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default GovMarketFilter;

