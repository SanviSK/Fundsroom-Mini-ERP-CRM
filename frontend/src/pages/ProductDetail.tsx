import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { ArrowLeft, Edit2, Archive, DollarSign, MapPin, Send, Table, AlertTriangle, Plus, Minus, AlertCircle } from 'lucide-react';

interface MovementCreator {
  id: string;
  name: string;
  email: string;
}

interface StockMovement {
  id: string;
  quantityChanged: number;
  movementType: 'IN' | 'OUT';
  reason: string;
  timestamp: string;
  creator: MovementCreator;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  category: string;
  unitPrice: number;
  currentStock: number;
  minStockAlert: number;
  location: string;
  stockMovements: StockMovement[];
}

const ProductDetail: React.FC = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Stock movement form state
  const [qty, setQty] = useState<number>(1);
  const [mType, setMType] = useState<'IN' | 'OUT'>('IN');
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const canEdit = user?.role === 'ADMIN' || user?.role === 'WAREHOUSE';

  const fetchProductDetail = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await client.get(`/products/${id}`);
      setProduct(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to fetch product profile details.');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProductDetail();
  }, [fetchProductDetail]);

  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (qty <= 0) {
      setFormError('Quantity must be a positive number');
      return;
    }
    if (!reason.trim()) {
      setFormError('Please provide a reason for this stock movement');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    try {
      const response = await client.post(`/products/${id}/stock-movement`, {
        quantityChanged: Number(qty),
        movementType: mType,
        reason: reason.trim(),
      });
      
      const { product: updatedProduct, movement: newMovement } = response.data;

      // Update local product state with new stock and prepend the movement
      if (product) {
        setProduct({
          ...product,
          currentStock: updatedProduct.currentStock,
          stockMovements: [newMovement, ...product.stockMovements],
        });
      }

      // Reset form
      setQty(1);
      setReason('');
    } catch (err: any) {
      setFormError(err.response?.data?.message || 'Failed to record stock movement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getMovementTypeBadge = (type: string) => {
    switch (type) {
      case 'IN': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'OUT': return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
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

  const isLowStock = product ? product.currentStock < product.minStockAlert : false;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Navigation Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/products')}
              className="h-9 w-9 items-center justify-center flex rounded-lg border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">Product Ledger Card</h2>
              <p className="text-slate-400 text-xs mt-0.5">Audit trail records and live stock balances</p>
            </div>
          </div>

          {canEdit && product && (
            <button
              onClick={() => navigate(`/products/${product.id}/edit`)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 hover:bg-slate-800 px-4 py-2 font-semibold text-xs text-slate-300 hover:text-white transition-all cursor-pointer shadow"
            >
              <Edit2 className="h-3.5 w-3.5" />
              <span>Edit Details</span>
            </button>
          )}
        </div>

        {error ? (
          <div className="glass-card border-red-500/20 bg-red-950/20 rounded-xl p-8 text-center text-red-400 text-sm">
            {error}
          </div>
        ) : isLoading ? (
          <div className="glass-card rounded-xl p-12 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Loading product information...</span>
          </div>
        ) : product ? (
          <div className="space-y-6">
            
            {/* Low stock warning banner */}
            {isLowStock && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-400 shadow-md">
                <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-500" />
                <div>
                  <div className="font-bold">Inventory Shortage Alert</div>
                  <p className="text-xs text-amber-500/80 mt-0.5">
                    Current stock level ({product.currentStock} units) is below the configured safety threshold ({product.minStockAlert} units). Consider replenishing inventory.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Product Info Card & Adjustment Form */}
              <div className="lg:col-span-1 space-y-6">
                
                {/* Product Fields Summary */}
                <div className="glass-card rounded-2xl p-6 space-y-6">
                  <div>
                    <span className="text-[10px] bg-slate-900 text-slate-400 border border-slate-800 px-2 py-0.5 rounded font-mono">
                      {product.sku}
                    </span>
                    <h3 className="text-xl font-bold text-white mt-2 leading-snug">{product.name}</h3>
                    <span className="inline-block text-[10px] text-purple-400 font-semibold bg-purple-500/5 border border-purple-500/10 px-2 py-0.5 rounded mt-1">
                      {product.category}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-900 text-xs">
                    {/* Price */}
                    <div className="space-y-1">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">Unit Price</span>
                      <div className="flex items-center text-slate-200 font-bold">
                        <DollarSign className="h-3.5 w-3.5 text-slate-500" />
                        <span>{product.unitPrice.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Stock Alert threshold */}
                    <div className="space-y-1">
                      <span className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">Alert Min</span>
                      <span className="font-bold text-slate-200">{product.minStockAlert} units</span>
                    </div>
                  </div>

                  {/* Location & Stock Count */}
                  <div className="pt-4 border-t border-slate-900 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs">
                        <MapPin className="h-4 w-4 text-slate-500" />
                        <span className="text-slate-400">Warehouse location:</span>
                      </div>
                      <span className="text-xs font-semibold text-slate-200">{product.location}</span>
                    </div>

                    <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
                      <span className="text-xs font-semibold text-slate-400">Live Inventory balance:</span>
                      <span className={`text-lg font-black ${isLowStock ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {product.currentStock} units
                      </span>
                    </div>
                  </div>
                </div>

                {/* Record Stock Movement Form (Gated) */}
                {canEdit ? (
                  <div className="glass-card glow-purple rounded-2xl p-6 space-y-4">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-purple-400">
                      Log Stock Movement
                    </h4>

                    {formError && (
                      <div className="flex items-start gap-2.5 rounded-lg border border-red-500/20 bg-red-950/20 p-3 text-xs text-red-400">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <div>{formError}</div>
                      </div>
                    )}

                    <form onSubmit={handleRecordMovement} className="space-y-4">
                      {/* Movement Type IN/OUT */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMType('IN')}
                          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                            mType === 'IN'
                              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 ring-2 ring-emerald-500/10'
                              : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Stock IN</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMType('OUT')}
                          className={`flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                            mType === 'OUT'
                              ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 ring-2 ring-rose-500/10'
                              : 'bg-slate-900/60 border-slate-800 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                          <span>Stock OUT</span>
                        </button>
                      </div>

                      {/* Quantity */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">
                          Adjust Quantity
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={qty}
                          onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-full bg-slate-900/60 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all"
                        />
                      </div>

                      {/* Reason */}
                      <div className="space-y-1.5">
                        <label className="block text-[10px] uppercase font-bold tracking-wider text-slate-500">
                          Reason / Description *
                        </label>
                        <textarea
                          rows={2}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="E.g. Purchase invoice, customer sales, damage scrap..."
                          className="w-full bg-slate-900/60 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500 transition-all placeholder:text-slate-600 resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 py-2.5 font-bold text-xs text-white shadow hover:from-purple-500 hover:to-blue-400 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
                      >
                        {isSubmitting ? (
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            <span>Commit Movement</span>
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl p-4 text-center text-xs text-slate-500">
                    Your role is view-only. You cannot record stock adjustments.
                  </div>
                )}
              </div>

              {/* Column 2: Movement Logs Table */}
              <div className="lg:col-span-2 space-y-6">
                <div className="glass-card rounded-2xl p-6 flex flex-col h-[580px] overflow-hidden">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 shrink-0">
                    <Table className="h-4 w-4 text-purple-400" />
                    Audit Logs (Stock Movements)
                  </h3>

                  <div className="flex-1 overflow-y-auto border border-slate-900 rounded-xl scrollbar-thin">
                    {product.stockMovements.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-12">
                        <Archive className="h-8 w-8 text-slate-650 mb-2" />
                        <div className="text-xs font-bold text-slate-400">No Audits Found</div>
                        <p className="text-[10px] text-slate-600 mt-0.5">Adjust stock counts to see the history here.</p>
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-900 bg-slate-900/30 text-[9px] font-bold uppercase tracking-wider text-slate-500 sticky top-0 backdrop-blur">
                            <th className="px-4 py-3">Logged Date</th>
                            <th className="px-4 py-3">Type</th>
                            <th className="px-4 py-3">Qty</th>
                            <th className="px-4 py-3">Recorded by</th>
                            <th className="px-4 py-3">Reason / Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900 text-xs">
                          {product.stockMovements.map((move) => (
                            <tr key={move.id} className="hover:bg-slate-900/10">
                              <td className="px-4 py-3 text-[10px] text-slate-400 font-medium">
                                {formatTimestamp(move.timestamp)}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded border ${getMovementTypeBadge(move.movementType)}`}>
                                  {move.movementType}
                                </span>
                              </td>
                              <td className="px-4 py-3 font-extrabold text-slate-200">
                                {move.quantityChanged} units
                              </td>
                              <td className="px-4 py-3 text-[10px] text-slate-300">
                                {move.creator?.name || 'Portal User'}
                              </td>
                              <td className="px-4 py-3 text-slate-400 leading-normal select-text break-words">
                                {move.reason}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>

            </div>
          </div>
        ) : null}
      </div>
    </Layout>
  );
};

export default ProductDetail;
