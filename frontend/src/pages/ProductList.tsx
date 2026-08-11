import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { Search, Plus, ChevronLeft, ChevronRight, Package, SlidersHorizontal, Eye, AlertTriangle } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlert: number;
  location: string;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const ProductList: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState<Product[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Categories list for filtering (we will fetch distinct ones or pre-populate common ones, let's collect from products dynamically or list common categories)
  const [categories, setCategories] = useState<string[]>([]);

  // Access checks
  const canEdit = user?.role === 'ADMIN' || user?.role === 'WAREHOUSE';

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 300);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await client.get('/products', {
        params: {
          page: currentPage,
          limit: 10,
          search: debouncedSearch,
          category: categoryFilter || undefined,
          lowStock: lowStockFilter ? 'true' : undefined,
        },
      });
      setProducts(response.data.data);
      setPagination(response.data.pagination);

      // Collect categories dynamically from fetched products if not set yet
      if (categories.length === 0 && response.data.data.length > 0) {
        // Also do a generic request or just gather from current dataset
        const uniqueCats = Array.from(new Set(response.data.data.map((p: Product) => p.category))) as string[];
        setCategories(uniqueCats);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch products. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearch, categoryFilter, lowStockFilter, categories.length]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleRowClick = (id: string) => {
    navigate(`/products/${id}`);
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Products & Inventory</h2>
            <p className="text-slate-400 text-xs mt-1">Monitor SKU balances, track stock movements, and manage locations</p>
          </div>
          {canEdit && (
            <button
              onClick={() => navigate('/products/new')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-4 py-2.5 font-semibold text-xs text-white shadow-lg hover:from-purple-500 hover:to-blue-400 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </button>
          )}
        </div>

        {/* Filters grid */}
        <div className="glass-card rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by product name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/60 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-4 w-full md:w-auto items-center">
            {/* Low stock toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none py-1.5 px-3 rounded-lg border border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 transition-colors">
              <input
                type="checkbox"
                checked={lowStockFilter}
                onChange={(e) => { setLowStockFilter(e.target.checked); setCurrentPage(1); }}
                className="rounded border-slate-700 bg-slate-950 text-purple-600 focus:ring-purple-500 h-3.5 w-3.5 cursor-pointer accent-purple-500"
              />
              <span className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                Low Stock Only
              </span>
            </label>

            {/* Category dropdown */}
            <div className="flex items-center gap-2 bg-slate-900/40 border border-slate-850 px-2.5 py-1.5 rounded-lg w-full sm:w-auto">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }}
                className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer pr-4 w-full"
              >
                <option value="" className="bg-slate-950 text-slate-300">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat} className="bg-slate-950 text-slate-300">
                    {cat}
                  </option>
                ))}
                {/* Seed backup categories in case of empty list */}
                {categories.length === 0 && (
                  <>
                    <option value="Electronics" className="bg-slate-950 text-slate-300">Electronics</option>
                    <option value="Furniture" className="bg-slate-950 text-slate-300">Furniture</option>
                    <option value="Apparel" className="bg-slate-950 text-slate-300">Apparel</option>
                    <option value="Logistics" className="bg-slate-950 text-slate-300">Logistics</option>
                  </>
                )}
              </select>
            </div>
          </div>
        </div>

        {/* Data Container */}
        {error ? (
          <div className="glass-card border-red-500/20 bg-red-950/20 rounded-xl p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : isLoading ? (
          <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Fetching inventory records...</span>
          </div>
        ) : products.length === 0 ? (
          <div className="glass-card rounded-xl p-16 text-center text-slate-400">
            <div className="h-12 w-12 rounded-full bg-slate-900 flex items-center justify-center mx-auto mb-4 border border-slate-800">
              <Package className="h-6 w-6 text-slate-500" />
            </div>
            <h3 className="text-base font-bold text-slate-300">No Products Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No inventory entries match your criteria.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Table view */}
            <div className="glass-card rounded-xl overflow-hidden shadow-xl border border-slate-800/40">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 bg-slate-900/30 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-4">Product details</th>
                      <th className="px-6 py-4">SKU / Code</th>
                      <th className="px-6 py-4">Category</th>
                      <th className="px-6 py-4">Unit Price</th>
                      <th className="px-6 py-4">Current Stock</th>
                      <th className="px-6 py-4">Warehouse Location</th>
                      <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-xs">
                    {products.map((p) => {
                      const isLowStock = p.currentStock < p.minStockAlert;
                      return (
                        <tr
                          key={p.id}
                          onClick={() => handleRowClick(p.id)}
                          className={`transition-colors cursor-pointer group ${
                            isLowStock
                              ? 'bg-red-500/5 hover:bg-red-500/10 border-l-2 border-l-amber-500'
                              : 'hover:bg-slate-900/40'
                          }`}
                        >
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-200 group-hover:text-purple-400 transition-colors">
                              {p.name}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <code className="text-xs bg-slate-900 text-slate-300 border border-slate-800 px-2 py-0.5 rounded">
                              {p.sku}
                            </code>
                          </td>
                          <td className="px-6 py-4 text-slate-400 font-medium">
                            {p.category}
                          </td>
                          <td className="px-6 py-4 text-slate-300 font-semibold">
                            ${p.unitPrice.toFixed(2)}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-1.5">
                              <span className={`font-extrabold ${isLowStock ? 'text-amber-400' : 'text-slate-100'}`}>
                                {p.currentStock}
                              </span>
                              {isLowStock && (
                                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                  Low Alert ({p.minStockAlert})
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-400">
                            {p.location}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleRowClick(p.id); }}
                              className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-purple-400 bg-slate-900/60 border border-slate-800 px-2 py-1 rounded transition-colors"
                            >
                              <Eye className="h-3 w-3" />
                              <span>Details</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between bg-slate-950/20 px-4 py-3 rounded-lg border border-slate-900">
                <div className="text-xs text-slate-500">
                  Showing page <span className="font-semibold text-slate-300">{pagination.page}</span> of <span className="font-semibold text-slate-300">{pagination.totalPages}</span> ({pagination.total} total)
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                    disabled={pagination.page === 1}
                    className="flex items-center gap-1 rounded border border-slate-850 px-2.5 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>
                  <button
                    onClick={() => setCurrentPage((p) => Math.min(p + 1, pagination.totalPages))}
                    disabled={pagination.page === pagination.totalPages}
                    className="flex items-center gap-1 rounded border border-slate-850 px-2.5 py-1 text-xs font-semibold text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition-colors disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default ProductList;
