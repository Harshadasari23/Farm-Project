import { format } from 'date-fns';

interface GovPriceRecord {
  id: number;
  commodity: string;
  market: string;
  district: string;
  state: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  arrival_date: string;
  updated_at: string;
}

interface GovMarketPriceTableProps {
  prices: GovPriceRecord[];
  isLoading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
}

export const GovMarketPriceTable = ({ prices, isLoading, page, totalPages, onPageChange }: GovMarketPriceTableProps) => {

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-12 card">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (prices.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-500">No market prices found for the selected criteria.</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 border-b">Commodity</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 border-b">State</th>
              <th className="text-left py-3 px-4 font-semibold text-gray-900 border-b">District / Market</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-900 border-b">Min Price (₹)</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-900 border-b">Max Price (₹)</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-900 border-b">Modal Price (₹)</th>
              <th className="text-right py-3 px-4 font-semibold text-gray-900 border-b">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {prices.map((price) => (
              <tr key={price.id} className="hover:bg-gray-50">
                <td className="py-3 px-4 font-medium">{price.commodity}</td>
                <td className="py-3 px-4">{price.state}</td>
                <td className="py-3 px-4">
                  <div>{price.market}</div>
                  <div className="text-xs text-gray-500">{price.district}</div>
                </td>
                <td className="py-3 px-4 text-right text-gray-600">{price.min_price}</td>
                <td className="py-3 px-4 text-right text-gray-600">{price.max_price}</td>
                <td className="py-3 px-4 text-right font-medium text-primary-600">{price.modal_price}</td>
                <td className="py-3 px-4 text-right whitespace-nowrap">
                  {format(new Date(price.arrival_date), 'MMM dd, yyyy')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3 sm:px-6 mt-4">
          <div className="flex flex-1 justify-between sm:hidden">
            <button
              onClick={() => onPageChange(page - 1)}
              disabled={page === 1}
              className="btn btn-secondary text-sm disabled:opacity-50"
            >
              Previous
            </button>
            <button
              onClick={() => onPageChange(page + 1)}
              disabled={page === totalPages}
              className="btn btn-secondary text-sm disabled:opacity-50"
            >
              Next
            </button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing page <span className="font-medium">{page}</span> of <span className="font-medium">{totalPages}</span>
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                <button
                  onClick={() => onPageChange(page - 1)}
                  disabled={page === 1}
                  className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                >
                  <span className="sr-only">Previous</span>
                  &larr;
                </button>
                <button
                  onClick={() => onPageChange(page + 1)}
                  disabled={page === totalPages}
                  className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50"
                >
                  <span className="sr-only">Next</span>
                  &rarr;
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
