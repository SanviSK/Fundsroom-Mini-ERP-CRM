import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { Search, Plus, ChevronLeft, ChevronRight, FileText, SlidersHorizontal, Eye } from 'lucide-react';

interface CustomerInfo {
  name: string;
  businessName: string;
}

interface Challan {
  id: string;
  challanNumber: string;
  customerId: string;
  customer: CustomerInfo;
  totalQuantity: number;
  status: 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
  createdAt: string;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const ChallanList: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [challans, setChallans] = useState<Challan[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1);
    }, 300);

    return () => clearTimeout(handler);
  }, [searchTerm]);

  const fetchChallans = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await client.get('/challans', {
        params: {
          page: currentPage,
          limit: 10,
          search: debouncedSearch,
          status: statusFilter || undefined,
        },
      });
      setChallans(response.data.data);
      setPagination(response.data.pagination);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch challans. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchChallans();
  }, [fetchChallans]);

  const handleRowClick = (id: string) => {
    navigate(`/challans/${id}`);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'CONFIRMED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      case 'CANCELLED':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/25';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/25';
    }
  };

  const formatTimestamp = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Sales Challans</h2>
            <p className="text-slate-400 text-xs mt-1">Manage, approve, and track client delivery challans</p>
          </div>
          {canEdit && (
            <button
              onClick={() => navigate('/challans/new')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-4 py-2.5 font-semibold text-xs text-white shadow-lg hover:from-purple-500 hover:to-blue-400 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>New Challan</span>
            </button>
          )}
        </div>

        {/* Filters Panel */}
        <div className="glass-card rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by challan number or customer name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/60 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all placeholder:text-slate-500"
            />
          </div>

          <div className="flex items-center gap-2 bg-slate-900/40 border border-slate-850 px-2.5 py-1.5 rounded-lg w-full md:w-auto">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer pr-4 w-full md:w-auto"
            >
              <option value="" className="bg-slate-950 text-slate-300">All Statuses</option>
              <option value="DRAFT" className="bg-slate-950 text-slate-300">Draft</option>
              <option value="CONFIRMED" className="bg-slate-950 text-slate-300">Confirmed</option>
              <option value="CANCELLED" className="bg-slate-950 text-slate-300">Cancelled</option>
            </select>
          </div>
        </div>

        {/* List Table Container */}
        {error ? (
          <div className="glass-card border-red-500/20 bg-red-950/20 rounded-xl p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : isLoading ? (
          <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Fetching challan files...</span>
          </div>
        ) : challans.length === 0 ? (
          <div className="glass-card rounded-xl p-16 text-center text-slate-400">
            <div className="h-12 w-12 rounded-full bg-slate-900 flex items-center justify-center mx-auto mb-4 border border-slate-800">
              <FileText className="h-6 w-6 text-slate-500" />
            </div>
            <h3 className="text-base font-bold text-slate-300">No Challans Logged</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              No delivery records match your query.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="glass-card rounded-xl overflow-hidden shadow-xl border border-slate-800/40">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 bg-slate-900/30 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-4">Challan No.</th>
                      <th className="px-6 py-4">Customer Name</th>
                      <th className="px-6 py-4">Business Name</th>
                      <th className="px-6 py-4">Total Qty</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Created Date</th>
                      <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-xs">
                    {challans.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => handleRowClick(c.id)}
                        className="hover:bg-slate-900/40 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <code className="text-xs bg-slate-900 text-slate-200 border border-slate-800 px-2 py-0.5 rounded font-mono group-hover:text-purple-400 transition-colors">
                            {c.challanNumber}
                          </code>
                        </td>
                        <td className="px-6 py-4 text-slate-300 font-semibold">
                          {c.customer?.name || 'Unknown'}
                        </td>
                        <td className="px-6 py-4 text-slate-400">
                          {c.customer?.businessName || '-'}
                        </td>
                        <td className="px-6 py-4 text-slate-300 font-bold">
                          {c.totalQuantity} units
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded border ${getStatusBadgeClass(c.status)}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-450">
                          {formatTimestamp(c.createdAt)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleRowClick(c.id); }}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-purple-400 bg-slate-900/60 border border-slate-800 px-2 py-1 rounded transition-colors"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Details</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination Controls */}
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

export default ChallanList;
