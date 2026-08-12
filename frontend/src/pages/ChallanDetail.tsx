import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { ArrowLeft, Edit2, FileText, CheckCircle2, XCircle, AlertCircle, RefreshCw } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';

interface CustomerInfo {
  id: string;
  name: string;
  mobile: string;
  email: string;
  businessName: string;
  address: string;
}

interface CreatorInfo {
  name: string;
  email: string;
}

interface ChallanItemSnapshot {
  productId: string;
  productName: string;
  sku: string;
  unitPrice: number;
  quantity: number;
}

interface Challan {
  id: string;
  challanNumber: string;
  customerId: string;
  customer: CustomerInfo;
  items: ChallanItemSnapshot[];
  totalQuantity: number;
  status: 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
  createdBy: string;
  creator: CreatorInfo;
  createdAt: string;
}

const ChallanDetail: React.FC = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [challan, setChallan] = useState<Challan | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Confirm modal state
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText: string;
    cancelText: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    confirmText: '',
    cancelText: '',
    onConfirm: () => {},
  });

  // Actions loading/error states
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';

  const fetchChallanDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await client.get(`/challans/${id}`);
      setChallan(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch challan profile details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchChallanDetail();
  }, [fetchChallanDetail]);

  const executeConfirmChallan = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const response = await client.post(`/challans/${id}/confirm`);
      setChallan(response.data.challan);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to confirm challan.');
    } finally {
      setActionLoading(false);
    }
  };

  const triggerConfirmChallan = () => {
    setModalConfig({
      isOpen: true,
      title: 'Confirm Challan Dispatch',
      message: 'Are you sure you want to CONFIRM this challan? This will deduct live product stock levels.',
      confirmText: 'Confirm Dispatch',
      cancelText: 'Go Back',
      onConfirm: () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        executeConfirmChallan();
      },
    });
  };

  const executeCancelChallan = async () => {
    setActionLoading(true);
    setActionError(null);
    try {
      const response = await client.post(`/challans/${id}/cancel`);
      setChallan(response.data.challan);
    } catch (err: any) {
      setActionError(err.response?.data?.message || 'Failed to cancel challan.');
    } finally {
      setActionLoading(false);
    }
  };

  const triggerCancelChallan = () => {
    const isConfirmed = challan?.status === 'CONFIRMED';
    const title = isConfirmed ? 'Cancel Confirmed Challan' : 'Cancel Draft Challan';
    const message = isConfirmed
      ? 'Cancelling a CONFIRMED challan will return all items back to stock inventory and log compensating IN entries. Are you sure you want to cancel?'
      : 'Are you sure you want to cancel this draft challan?';

    setModalConfig({
      isOpen: true,
      title,
      message,
      confirmText: 'Confirm Cancel',
      cancelText: 'Go Back',
      onConfirm: () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
        executeCancelChallan();
      },
    });
  };

  const handleDownloadInvoice = async () => {
    if (!challan) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const response = await client.get(`/challans/${id}/invoice`, {
        responseType: 'blob',
      });
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice-${challan.challanNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setActionError('Failed to download invoice. Please try again.');
    } finally {
      setActionLoading(false);
    }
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
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Grand totals
  const grandTotalValue = challan
    ? challan.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
    : 0;

  return (
    <Layout>
      <div className="space-y-6">
        
        {/* Navigation Action bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/challans')}
              className="h-9 w-9 items-center justify-center flex rounded-lg border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">Challan Summary</h2>
              <p className="text-slate-400 text-xs mt-0.5">Details, snapshot logs, and state managers</p>
            </div>
          </div>

          {/* Action buttons panel */}
          {challan && (
            <div className="flex flex-wrap gap-2.5">
              {/* Download Invoice (All authenticated roles when CONFIRMED) */}
              {challan.status === 'CONFIRMED' && (
                <button
                  disabled={actionLoading}
                  onClick={handleDownloadInvoice}
                  className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-3.5 py-2 font-semibold text-xs text-white cursor-pointer transition-all shadow-md disabled:opacity-50"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Download Invoice</span>
                </button>
              )}

              {/* SALES/ADMIN Gated Actions */}
              {canEdit && (
                <>
                  {/* DRAFT Actions */}
                  {challan.status === 'DRAFT' && (
                    <>
                      <button
                        onClick={() => navigate(`/challans/${challan.id}/edit`)}
                        className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 px-3.5 py-2 font-semibold text-xs text-slate-300 hover:text-white cursor-pointer transition-all shadow"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                        <span>Edit Draft</span>
                      </button>
                      <button
                        disabled={actionLoading}
                        onClick={triggerCancelChallan}
                        className="flex items-center gap-1.5 rounded-lg border border-red-950/20 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2 font-semibold text-xs text-rose-450 cursor-pointer transition-all disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        <span>Cancel Challan</span>
                      </button>
                      <button
                        disabled={actionLoading}
                        onClick={triggerConfirmChallan}
                        className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 px-4 py-2 font-semibold text-xs text-white cursor-pointer transition-all shadow-md disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Confirm Dispatch</span>
                      </button>
                    </>
                  )}

                  {/* CONFIRMED Actions */}
                  {challan.status === 'CONFIRMED' && (
                    <button
                      disabled={actionLoading}
                      onClick={triggerCancelChallan}
                      className="flex items-center gap-1.5 rounded-lg border border-red-950/20 bg-rose-500/10 hover:bg-rose-500/20 px-3.5 py-2 font-semibold text-xs text-rose-450 cursor-pointer transition-all disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Cancel (Return Stock)</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Global Loading / Errors */}
        {error ? (
          <div className="glass-card border-red-500/20 bg-red-950/20 rounded-xl p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : isLoading ? (
          <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Loading delivery receipt...</span>
          </div>
        ) : challan ? (
          <div className="space-y-6">
            
            {/* Inline Action Errors */}
            {actionError && (
              <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-950/40 p-4 text-sm text-red-400 shadow-md">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-red-500" />
                <div>
                  <div className="font-bold">Transaction Failed</div>
                  <p className="text-xs text-red-400/90 mt-0.5">{actionError}</p>
                </div>
              </div>
            )}

            {/* Compensation Warn Alert */}
            {actionLoading && (
              <div className="flex items-center gap-2.5 rounded-lg bg-purple-600/15 border border-purple-500/20 p-3 text-xs text-purple-400">
                <RefreshCw className="h-4 w-4 animate-spin text-purple-400" />
                <span>Processing transaction updates...</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Challan Fields Summary */}
              <div className="lg:col-span-1 space-y-6">
                <div className="glass-card rounded-2xl p-6 space-y-6">
                  
                  {/* Title & Status */}
                  <div className="flex items-center justify-between border-b border-slate-900 pb-4">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest block font-bold">Challan Card</span>
                      <code className="text-sm font-black text-white font-mono">{challan.challanNumber}</code>
                    </div>
                    <span className={`inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded border ${getStatusBadgeClass(challan.status)}`}>
                      {challan.status}
                    </span>
                  </div>

                  {/* Customer Card */}
                  <div className="space-y-2">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Consignee Client</span>
                    <div className="bg-slate-900/50 border border-slate-850 p-3.5 rounded-xl space-y-1.5 text-xs text-slate-400">
                      <div className="font-extrabold text-slate-200">{challan.customer.name}</div>
                      {challan.customer.businessName && (
                        <div className="font-semibold text-purple-400 text-[10px]">{challan.customer.businessName}</div>
                      )}
                      <div className="text-[11px] pt-1 text-slate-450 select-text">
                        Mobile: {challan.customer.mobile}<br />
                        Email: {challan.customer.email}
                      </div>
                      <div className="text-[10px] border-t border-slate-950 pt-1.5 mt-1.5 break-words select-text">
                        <b>Delivery Address:</b><br />
                        {challan.customer.address}
                      </div>
                    </div>
                  </div>

                  {/* Creation Logs Audit */}
                  <div className="pt-4 border-t border-slate-900 space-y-2 text-xs">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500 font-semibold">Assigned Creator:</span>
                      <span className="text-slate-300 font-medium">{challan.creator?.name || 'Portal User'}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="text-slate-500 font-semibold">Created Date:</span>
                      <span className="text-slate-350 font-mono text-[10px]">{formatTimestamp(challan.createdAt)}</span>
                    </div>
                  </div>

                </div>
              </div>

              {/* Items Snapshots Details Grid */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card rounded-2xl p-6 flex flex-col h-[520px] overflow-hidden">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 shrink-0">
                    <FileText className="h-4 w-4 text-purple-400" />
                    Delivery Item Details (Snapshot)
                  </h3>

                  {/* Items List Table */}
                  <div className="flex-1 overflow-y-auto border border-slate-900 rounded-xl scrollbar-thin">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-900 bg-slate-900/30 text-[9px] font-bold uppercase tracking-wider text-slate-500 sticky top-0 backdrop-blur">
                          <th className="px-4 py-3">Product Name</th>
                          <th className="px-4 py-3">SKU</th>
                          <th className="px-4 py-3 text-right">Unit Price</th>
                          <th className="px-4 py-3 text-center">Qty</th>
                          <th className="px-4 py-3 text-right">Line Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-900 text-xs">
                        {challan.items.map((item, index) => (
                          <tr key={index} className="hover:bg-slate-900/10">
                            <td className="px-4 py-3 font-bold text-slate-200">
                              {item.productName}
                            </td>
                            <td className="px-4 py-3">
                              <code className="text-xs bg-slate-900 text-slate-300 border border-slate-800 px-1.5 py-0.5 rounded font-mono">
                                {item.sku}
                              </code>
                            </td>
                            <td className="px-4 py-3 text-right text-slate-300 font-semibold">
                              ${item.unitPrice.toFixed(2)}
                            </td>
                            <td className="px-4 py-3 text-center text-slate-200 font-extrabold">
                              {item.quantity}
                            </td>
                            <td className="px-4 py-3 text-right text-purple-400 font-extrabold">
                              ${(item.unitPrice * item.quantity).toFixed(2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Totals Bar */}
                  <div className="shrink-0 mt-4 pt-4 border-t border-slate-900 grid grid-cols-2 gap-4 text-xs font-bold text-slate-400">
                    <div className="bg-slate-900/40 border border-slate-850/60 p-3 rounded-lg flex justify-between items-center">
                      <span>Total quantity:</span>
                      <span className="text-slate-100 text-sm font-black">{challan.totalQuantity} units</span>
                    </div>
                    <div className="bg-slate-900/40 border border-slate-850/60 p-3 rounded-lg flex justify-between items-center">
                      <span>Total Value:</span>
                      <span className="text-purple-400 text-sm font-black">${grandTotalValue.toFixed(2)}</span>
                    </div>
                  </div>

                </div>
              </div>

            </div>

          </div>
        ) : null}
      </div>

      <ConfirmModal
        isOpen={modalConfig.isOpen}
        title={modalConfig.title}
        message={modalConfig.message}
        confirmText={modalConfig.confirmText}
        cancelText={modalConfig.cancelText}
        onConfirm={modalConfig.onConfirm}
        onCancel={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
      />
    </Layout>
  );
};

export default ChallanDetail;
