import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { ArrowLeft, Save, AlertCircle, ShieldAlert } from 'lucide-react';

// Product form schema (matches create schema)
const productFormSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  sku: z.string().min(1, 'SKU is required'),
  category: z.string().min(1, 'Category is required'),
  unitPrice: z.number({ invalid_type_error: 'Unit price must be a number' }).positive('Unit price must be a positive number'),
  minStockAlert: z.number({ invalid_type_error: 'Minimum stock alert must be a number' }).int().nonnegative('Minimum stock alert must be a non-negative integer'),
  location: z.string().min(1, 'Warehouse location is required'),
  currentStock: z.number({ invalid_type_error: 'Initial stock must be a number' }).int().nonnegative('Initial stock must be a non-negative integer'),
});

type ProductFormInputs = z.infer<typeof productFormSchema>;

const ProductForm: React.FC = () => {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const isEditMode = !!id;

  const [isLoading, setIsLoading] = useState(isEditMode);
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormInputs>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      sku: '',
      category: '',
      unitPrice: 0,
      minStockAlert: 10,
      location: '',
      currentStock: 0,
    },
  });

  const canEdit = user?.role === 'ADMIN' || user?.role === 'WAREHOUSE';

  useEffect(() => {
    if (isEditMode && canEdit) {
      const loadProduct = async () => {
        setIsLoading(true);
        try {
          const response = await client.get(`/products/${id}`);
          const data = response.data;
          
          setValue('name', data.name);
          setValue('sku', data.sku);
          setValue('category', data.category);
          setValue('unitPrice', data.unitPrice);
          setValue('minStockAlert', data.minStockAlert);
          setValue('location', data.location);
        } catch (err: any) {
          setApiError(err.response?.data?.message || 'Failed to load product details.');
        } finally {
          setIsLoading(false);
        }
      };

      loadProduct();
    }
  }, [id, isEditMode, setValue, canEdit]);

  const onSubmit = async (data: ProductFormInputs) => {
    setApiError(null);
    try {
      let response;
      if (isEditMode) {
        // Strip out fields that cannot be directly edited, like SKU and currentStock
        const updateData = {
          name: data.name,
          category: data.category,
          unitPrice: Number(data.unitPrice),
          minStockAlert: Number(data.minStockAlert),
          location: data.location,
        };
        response = await client.put(`/products/${id}`, updateData);
      } else {
        const createData = {
          ...data,
          unitPrice: Number(data.unitPrice),
          minStockAlert: Number(data.minStockAlert),
          currentStock: Number(data.currentStock),
        };
        response = await client.post('/products', createData);
      }

      navigate(`/products/${response.data.id}`);
    } catch (err: any) {
      if (err.response) {
        if (err.response.status === 409) {
          setError('sku', {
            type: 'server',
            message: err.response.data.message || 'SKU must be unique',
          });
          setApiError(err.response.data.message || 'Duplicate SKU entry.');
        } else if (err.response.data && err.response.data.errors) {
          const backendErrors = err.response.data.errors;
          Object.keys(backendErrors).forEach((key) => {
            setError(key as any, {
              type: 'server',
              message: backendErrors[key],
            });
          });
          setApiError('Validation failed. Please correct the fields marked below.');
        } else {
          setApiError(err.response.data.message || 'Failed to save product.');
        }
      } else {
        setApiError('Failed to establish connection with server.');
      }
    }
  };

  // Role Access Guard
  if (!canEdit) {
    return (
      <Layout>
        <div className="glass-card border-red-500/20 bg-red-950/10 rounded-2xl p-12 text-center max-w-xl mx-auto my-8">
          <div className="h-14 w-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
            <ShieldAlert className="h-7 w-7 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Access Denied</h2>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Your department role (<b>{user?.role}</b>) does not possess permission to execute inventory writing tasks. Please contact the administrator.
          </p>
          <button
            onClick={() => navigate('/products')}
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-850 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Inventory</span>
          </button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto space-y-6">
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
              {isEditMode ? 'Edit Product Item' : 'Add New Product'}
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              {isEditMode ? 'Modify static product configurations' : 'Register a new stock keeping unit in the ledger'}
            </p>
          </div>
        </div>

        {/* Api Error Bar */}
        {apiError && (
          <div className="flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-950/40 p-4 text-sm text-red-400">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>{apiError}</div>
          </div>
        )}

        {isLoading ? (
          <div className="glass-card rounded-2xl p-16 flex flex-col items-center justify-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
            <span className="text-slate-400 text-xs font-semibold">Loading product item...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="glass-card glow-purple rounded-2xl p-6 md:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Product Name */}
              <div className="space-y-1.5 col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Product Name *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.name ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="Industrial Steel Pipes - 10m"
                />
                {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
              </div>

              {/* SKU */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Stock Keeping Unit (SKU) *
                </label>
                <input
                  type="text"
                  {...register('sku')}
                  disabled={isEditMode}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all disabled:opacity-50 disabled:pointer-events-none ${
                    errors.sku ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="SKU-STEEL-10M"
                />
                {errors.sku && <p className="text-xs text-red-400">{errors.sku.message}</p>}
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Category *
                </label>
                <input
                  type="text"
                  {...register('category')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.category ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="Hardware / Piping"
                />
                {errors.category && <p className="text-xs text-red-400">{errors.category.message}</p>}
              </div>

              {/* Unit Price */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Unit Price ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  {...register('unitPrice', { valueAsNumber: true })}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.unitPrice ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="49.99"
                />
                {errors.unitPrice && <p className="text-xs text-red-400">{errors.unitPrice.message}</p>}
              </div>

              {/* Min Stock Alert */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Low Stock Alert Level *
                </label>
                <input
                  type="number"
                  {...register('minStockAlert', { valueAsNumber: true })}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.minStockAlert ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="10"
                />
                {errors.minStockAlert && <p className="text-xs text-red-400">{errors.minStockAlert.message}</p>}
              </div>

              {/* Warehouse Location */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Warehouse Location *
                </label>
                <input
                  type="text"
                  {...register('location')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.location ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="Aisle A, Shelf 3"
                />
                {errors.location && <p className="text-xs text-red-400">{errors.location.message}</p>}
              </div>

              {/* Initial Stock (Only visible in Add Mode) */}
              {!isEditMode && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Initial Stock Count
                  </label>
                  <input
                    type="number"
                    {...register('currentStock', { valueAsNumber: true })}
                    className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                      errors.currentStock ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                    }`}
                    placeholder="0"
                  />
                  {errors.currentStock && <p className="text-xs text-red-400">{errors.currentStock.message}</p>}
                </div>
              )}
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-900">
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
                    <span>{isEditMode ? 'Update Product' : 'Register Product'}</span>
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

export default ProductForm;
