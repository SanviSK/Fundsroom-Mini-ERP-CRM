import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { ArrowLeft, Save, Trash2, Plus, AlertCircle, ShieldAlert } from 'lucide-react';

interface Customer {
  id: string;
  name: string;
  businessName: string;
}

interface Product {
  id: string;
  name: string;
  sku: string;
  currentStock: number;
  unitPrice: number;
}

interface LineItem {
  productId: string;
  quantity: number;
}

const ChallanForm: React.FC = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = !!id;

  // Static lists loaded from APIs
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  // Form states
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [lineItems, setLineItems] = useState<LineItem[]>([{ productId: '', quantity: 1 }]);

  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';

  useEffect(() => {
    if (!canEdit) return;

    const loadFormDependencies = async () => {
      setIsLoading(true);
      setApiError(null);
      try {
        // Fetch customers & products (unpaginated/large limits to list for selector)
        const [custRes, prodRes] = await Promise.all([
          client.get('/customers', { params: { limit: 100 } }),
          client.get('/products', { params: { limit: 100 } }),
        ]);
        setCustomers(custRes.data.data);
        setProducts(prodRes.data.data);

        // In edit mode, load existing draft challan
        if (isEditMode) {
          const challanRes = await client.get(`/challans/${id}`);
          const challanData = challanRes.data;

          if (challanData.status !== 'DRAFT') {
            setApiError(`Cannot edit a confirmed or cancelled challan. Current status is: ${challanData.status}`);
            // Redirect after delay
            setTimeout(() => {
              navigate(`/challans/${id}`);
            }, 3000);
            return;
          }

          setSelectedCustomerId(challanData.customerId);
          
          // Re-populate line items from snapshots stored in DB
          const loadedItems = challanData.items.map((item: any) => ({
            productId: item.productId,
            quantity: item.quantity,
          }));
          setLineItems(loadedItems.length > 0 ? loadedItems : [{ productId: '', quantity: 1 }]);
        }
      } catch (err: any) {
        setApiError(err.response?.data?.message || 'Failed to load options from server.');
      } finally {
        setIsLoading(false);
      }
    };

    loadFormDependencies();
  }, [id, isEditMode, navigate, canEdit]);

  const handleAddLine = () => {
    setLineItems([...lineItems, { productId: '', quantity: 1 }]);
  };

  const handleRemoveLine = (index: number) => {
    if (lineItems.length === 1) return;
    const newItems = [...lineItems];
    newItems.splice(index, 1);
    setLineItems(newItems);
  };

  const handleLineChange = (index: number, field: keyof LineItem, value: any) => {
    const newItems = [...lineItems];
    if (field === 'productId') {
      newItems[index].productId = value;
    } else if (field === 'quantity') {
      newItems[index].quantity = Math.max(1, parseInt(value) || 1);
    }
    setLineItems(newItems);
  };

  // Running sum of quantities
  const totalQuantity = lineItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    // Validation
    if (!selectedCustomerId) {
      setApiError('Please select a customer.');
      return;
    }

    const invalidLines = lineItems.some((line) => !line.productId || line.quantity <= 0);
    if (invalidLines) {
      setApiError('All lines must have a valid product selected and a quantity greater than zero.');
      return;
    }

    // Check for duplicate products in lines
    const productIds = lineItems.map((item) => item.productId);
    const duplicates = productIds.filter((id, index) => productIds.indexOf(id) !== index);
    if (duplicates.length > 0) {
      setApiError('Duplicate product lines detected. Please combine lines or select different products.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        customerId: selectedCustomerId,
        items: lineItems,
      };

      let response;
      if (isEditMode) {
        response = await client.put(`/challans/${id}`, payload);
      } else {
        response = await client.post('/challans', payload);
      }

      navigate(`/challans/${response.data.id}`);
    } catch (err: any) {
      setApiError(err.response?.data?.message || 'Failed to submit challan. Please verify inputs.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!canEdit) {
    return (
      <Layout>
        <div className="glass-card border-red-500/20 bg-red-950/10 rounded-2xl p-12 text-center max-w-xl mx-auto my-8">
          <div className="h-14 w-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
            <ShieldAlert className="h-7 w-7 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Access Denied</h2>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Your department role (<b>{user?.role}</b>) does not possess permission to execute sales challan writing tasks. Please contact the administrator.
          </p>
          <button
            onClick={() => navigate('/challans')}
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-850 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Challans List</span>
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="h-9 w-9 items-center justify-center flex rounded-lg border border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">
              {isEditMode ? 'Edit Challan' : 'Create Sales Challan'}
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              {isEditMode ? 'Modify draft delivery specifications' : 'Build a new delivery note ledger as a DRAFT'}
            </p>
          </div>
        </div>

        {/* Api Error Alerts */}
        {apiError && (
          <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-950/40 p-4 text-sm text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>{apiError}</div>
          </div>
        )}

        {isLoading ? (
          <div className="glass-card rounded-2xl p-16 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Configuring form fields...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Customer select card */}
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-400">
                1. Customer Assignment
              </h3>
              
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400">
                  Select Customer *
                </label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all cursor-pointer"
                >
                  <option value="" className="bg-slate-950 text-slate-400">-- Choose Client Profile --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id} className="bg-slate-950 text-slate-200">
                      {c.name} {c.businessName ? `(${c.businessName})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Line items card */}
            <div className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-400">
                  2. Product Snapshots & Quantities
                </h3>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="flex items-center gap-1 text-[11px] font-bold text-purple-400 hover:text-purple-300 transition-colors bg-purple-500/5 hover:bg-purple-500/10 border border-purple-500/15 py-1.5 px-3 rounded-lg cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add Line Item</span>
                </button>
              </div>

              {/* Line items inputs */}
              <div className="space-y-3">
                {lineItems.map((item, index) => {
                  // Find current stock for selected product
                  const prod = products.find((p) => p.id === item.productId);
                  const availableStock = prod ? prod.currentStock : 0;
                  
                  return (
                    <div key={index} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-slate-900/30 border border-slate-850 p-3 rounded-xl">
                      {/* Product Selector */}
                      <div className="flex-1 space-y-1">
                        <select
                          value={item.productId}
                          onChange={(e) => handleLineChange(index, 'productId', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 cursor-pointer"
                        >
                          <option value="">-- Select Product --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} [{p.sku}] (Stock: {p.currentStock})
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Stock Info Tag */}
                      {item.productId && (
                        <div className="flex items-center justify-between sm:justify-start px-2 py-1 bg-slate-950/60 border border-slate-800 rounded-md text-[10px] text-slate-400">
                          <span className="sm:hidden">Available Stock:</span>
                          <span className={`font-mono font-bold ml-1 ${availableStock === 0 ? 'text-rose-400' : 'text-slate-300'}`}>
                            {availableStock} units
                          </span>
                        </div>
                      )}

                      {/* Quantity */}
                      <div className="w-full sm:w-28 space-y-1">
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => handleLineChange(index, 'quantity', e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono"
                        />
                      </div>

                      {/* Remove action */}
                      <button
                        type="button"
                        disabled={lineItems.length === 1}
                        onClick={() => handleRemoveLine(index)}
                        className="h-8 w-8 flex items-center justify-center rounded-lg border border-slate-850 bg-slate-900/60 text-slate-500 hover:text-rose-450 disabled:opacity-40 disabled:pointer-events-none hover:bg-rose-500/5 hover:border-rose-500/10 cursor-pointer transition-all self-end sm:self-center"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Total Summary Footer */}
              <div className="flex items-center justify-between border-t border-slate-900 pt-4 text-xs">
                <span className="font-bold text-slate-400">Running Total Quantity:</span>
                <span className="text-sm font-black text-white">{totalQuantity} units</span>
              </div>
            </div>

            {/* Submission Actions */}
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-lg border border-slate-800 bg-slate-900/60 hover:bg-slate-800 px-5 py-2.5 text-xs font-semibold text-slate-400 hover:text-slate-200 cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-5 py-2.5 font-semibold text-xs text-white shadow-lg hover:from-purple-500 hover:to-blue-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 active:scale-[0.98] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                {isSubmitting ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>Save as Draft</span>
                  </>
                )}
              </button>
            </div>

          </form>
        )}
      </div>
    </Layout>
  );
};

export default ChallanForm;
