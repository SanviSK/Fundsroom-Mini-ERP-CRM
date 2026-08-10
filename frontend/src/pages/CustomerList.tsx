import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { Search, Plus, ChevronLeft, ChevronRight, UserPlus, SlidersHorizontal, Eye } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  customerType: 'RETAIL' | 'WHOLESALE' | 'DISTRIBUTOR';
  status: 'LEAD' | 'ACTIVE' | 'INACTIVE';
  followUpDate: string | null;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const CustomerList: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [pagination, setPagination] = useState<PaginationInfo>({ total: 0, page: 1, limit: 10, totalPages: 1 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Zod-like access controls
  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';

  // Debouncing search term
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm);
      setCurrentPage(1); // Reset page on new search
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await client.get('/customers', {
        params: {
          page: currentPage,
          limit: 10,
          search: debouncedSearch,
          status: statusFilter || undefined,
          customerType: typeFilter || undefined,
        },
      });
      setCustomers(response.data.data);
      setPagination(response.data.pagination);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch customer list. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, debouncedSearch, statusFilter, typeFilter]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleRowClick = (id: string) => {
    navigate(`/customers/${id}`);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'LEAD': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'ACTIVE': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'INACTIVE': return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'RETAIL': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'WHOLESALE': return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      case 'DISTRIBUTOR': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">Customer Directory</h2>
            <p className="text-slate-400 text-xs mt-1">Configure profile segments and access customer histories</p>
          </div>
          {canEdit && (
            <button
              onClick={() => navigate('/customers/new')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-4 py-2.5 font-semibold text-xs text-white shadow-lg hover:from-purple-500 hover:to-blue-400 active:scale-[0.98] transition-all cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Customer</span>
            </button>
          )}
        </div>

        {/* Filters grid */}
        <div className="glass-card rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name, mobile, email, or business..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900/60 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all placeholder:text-slate-500"
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-3 w-full md:w-auto">
            <div className="flex items-center gap-2 bg-slate-900/40 border border-slate-850 px-2.5 py-1.5 rounded-lg w-full sm:w-auto">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer pr-4"
              >
                <option value="" className="bg-slate-950 text-slate-300">All Statuses</option>
                <option value="LEAD" className="bg-slate-950 text-slate-300">Lead</option>
                <option value="ACTIVE" className="bg-slate-950 text-slate-300">Active</option>
                <option value="INACTIVE" className="bg-slate-950 text-slate-300">Inactive</option>
              </select>
            </div>

            <div className="flex items-center gap-2 bg-slate-900/40 border border-slate-850 px-2.5 py-1.5 rounded-lg w-full sm:w-auto">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-500" />
              <select
                value={typeFilter}
                onChange={(e) => { setTypeFilter(e.target.value); setCurrentPage(1); }}
                className="bg-transparent text-xs text-slate-300 focus:outline-none cursor-pointer pr-4"
              >
                <option value="" className="bg-slate-950 text-slate-300">All Types</option>
                <option value="RETAIL" className="bg-slate-950 text-slate-300">Retail</option>
                <option value="WHOLESALE" className="bg-slate-950 text-slate-300">Wholesale</option>
                <option value="DISTRIBUTOR" className="bg-slate-950 text-slate-300">Distributor</option>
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
            <span className="text-slate-400 text-xs font-semibold">Fetching customer records...</span>
          </div>
        ) : customers.length === 0 ? (
          <div className="glass-card rounded-xl p-16 text-center text-slate-400">
            <div className="h-12 w-12 rounded-full bg-slate-900 flex items-center justify-center mx-auto mb-4 border border-slate-800">
              <UserPlus className="h-6 w-6 text-slate-500" />
            </div>
            <h3 className="text-base font-bold text-slate-300">No Customers Found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Try adjusting your filters or search keywords.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Table / Grid view */}
            <div className="glass-card rounded-xl overflow-hidden shadow-xl border border-slate-800/40">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-850 bg-slate-900/30 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="px-6 py-4">Business / Contact</th>
                      <th className="px-6 py-4">Contact info</th>
                      <th className="px-6 py-4">Customer Type</th>
                      <th className="px-6 py-4">Status</th>
                      <th className="px-6 py-4">Follow-Up Date</th>
                      <th className="px-6 py-4 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850 text-xs">
                    {customers.map((c) => (
                      <tr
                        key={c.id}
                        onClick={() => handleRowClick(c.id)}
                        className="hover:bg-slate-900/40 transition-colors cursor-pointer group"
                      >
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-200 group-hover:text-purple-400 transition-colors">
                            {c.businessName}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{c.name}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-slate-300 font-medium">{c.mobile}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{c.email}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getTypeBadge(c.customerType)}`}>
                            {c.customerType}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(c.status)}`}>
                            {c.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-400 font-medium">
                          {c.followUpDate ? new Date(c.followUpDate).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                          }) : (
                            <span className="text-slate-600">—</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleRowClick(c.id); }}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-purple-400 bg-slate-900/60 border border-slate-800 px-2 py-1 rounded transition-colors"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View</span>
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

export default CustomerList;
