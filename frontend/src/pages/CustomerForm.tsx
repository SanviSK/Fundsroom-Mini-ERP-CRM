import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { ArrowLeft, Save, AlertCircle, ShieldAlert } from 'lucide-react';

const customerFormSchema = z.object({
  name: z.string().min(1, 'Full name is required'),
  mobile: z.string().min(10, 'Mobile number must be at least 10 digits'),
  email: z.string().email('Please enter a valid email address'),
  businessName: z.string().min(1, 'Business name is required'),
  gstNumber: z.string().optional().or(z.literal('')),
  customerType: z.enum(['RETAIL', 'WHOLESALE', 'DISTRIBUTOR'], {
    errorMap: () => ({ message: 'Please select a valid customer type' }),
  }),
  address: z.string().min(1, 'Address is required'),
  status: z.enum(['LEAD', 'ACTIVE', 'INACTIVE'], {
    errorMap: () => ({ message: 'Please select a valid status' }),
  }),
  followUpDate: z.string().optional().or(z.literal('')),
});

type CustomerFormInputs = z.infer<typeof customerFormSchema>;

const CustomerForm: React.FC = () => {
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
  } = useForm<CustomerFormInputs>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      name: '',
      mobile: '',
      email: '',
      businessName: '',
      gstNumber: '',
      customerType: 'RETAIL',
      address: '',
      status: 'LEAD',
      followUpDate: '',
    },
  });

  // Access check
  const canEdit = user?.role === 'ADMIN' || user?.role === 'SALES';

  useEffect(() => {
    if (isEditMode && canEdit) {
      const loadCustomer = async () => {
        setIsLoading(true);
        try {
          const response = await client.get(`/customers/${id}`);
          const data = response.data;
          
          // Prefill values
          setValue('name', data.name);
          setValue('mobile', data.mobile);
          setValue('email', data.email);
          setValue('businessName', data.businessName);
          setValue('gstNumber', data.gstNumber || '');
          setValue('customerType', data.customerType);
          setValue('address', data.address);
          setValue('status', data.status);
          
          if (data.followUpDate) {
            // Convert to YYYY-MM-DD
            const dateStr = new Date(data.followUpDate).toISOString().split('T')[0];
            setValue('followUpDate', dateStr);
          }
        } catch (err: any) {
          setApiError(err.response?.data?.message || 'Failed to load customer profile.');
        } finally {
          setIsLoading(false);
        }
      };

      loadCustomer();
    }
  }, [id, isEditMode, setValue, canEdit]);

  const onSubmit = async (data: CustomerFormInputs) => {
    setApiError(null);
    try {
      // Map empty strings to null for optional database fields
      const submitData = {
        ...data,
        gstNumber: data.gstNumber || null,
        followUpDate: data.followUpDate || null,
      };

      let response;
      if (isEditMode) {
        response = await client.put(`/customers/${id}`, submitData);
      } else {
        response = await client.post('/customers', submitData);
      }

      navigate(`/customers/${response.data.id}`);
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.errors) {
        // Map backend validation errors back to inputs
        const backendErrors = err.response.data.errors;
        Object.keys(backendErrors).forEach((key) => {
          setError(key as keyof CustomerFormInputs, {
            type: 'server',
            message: backendErrors[key],
          });
        });
        setApiError('Validation failed. Please correct the fields marked below.');
      } else {
        setApiError(err.response?.data?.message || 'Failed to save customer details.');
      }
    }
  };

  // Role Protection Gating
  if (!canEdit) {
    return (
      <Layout>
        <div className="glass-card border-red-500/20 bg-red-950/10 rounded-2xl p-12 text-center max-w-xl mx-auto my-8">
          <div className="h-14 w-14 rounded-full bg-red-500/10 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
            <ShieldAlert className="h-7 w-7 text-red-400" />
          </div>
          <h2 className="text-xl font-bold text-slate-100">Access Denied</h2>
          <p className="text-xs text-slate-400 mt-2 leading-relaxed">
            Your department role (<b>{user?.role}</b>) does not possess permission to execute CRM writing tasks. Please contact the administrator.
          </p>
          <button
            onClick={() => navigate('/customers')}
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold bg-slate-900 border border-slate-800 text-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-850 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Directory</span>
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
              {isEditMode ? 'Edit Customer Profile' : 'Add New Customer'}
            </h2>
            <p className="text-slate-400 text-xs mt-1">
              {isEditMode ? 'Modify specific details and follow-up indicators' : 'Register a new business account inside the portal'}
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
            <span className="text-slate-400 text-xs font-semibold">Loading customer record...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="glass-card glow-purple rounded-2xl p-6 md:p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Business Name */}
              <div className="space-y-1.5 col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Business Name *
                </label>
                <input
                  type="text"
                  {...register('businessName')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.businessName ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="Acme Distribution Ltd."
                />
                {errors.businessName && (
                  <p className="text-xs text-red-400">{errors.businessName.message}</p>
                )}
              </div>

              {/* Customer Contact Name */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Contact Name *
                </label>
                <input
                  type="text"
                  {...register('name')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.name ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="John Doe"
                />
                {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
              </div>

              {/* Contact Mobile */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Mobile Number *
                </label>
                <input
                  type="text"
                  {...register('mobile')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.mobile ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="9876543210"
                />
                {errors.mobile && <p className="text-xs text-red-400">{errors.mobile.message}</p>}
              </div>

              {/* Contact Email */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Email Address *
                </label>
                <input
                  type="email"
                  {...register('email')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.email ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="john@acme.com"
                />
                {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
              </div>

              {/* GST Number */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  GST Number (Optional)
                </label>
                <input
                  type="text"
                  {...register('gstNumber')}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all"
                  placeholder="27AAAAA1111A1Z1"
                />
              </div>

              {/* Customer Type */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Customer Type *
                </label>
                <select
                  {...register('customerType')}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all cursor-pointer"
                >
                  <option value="RETAIL">Retail</option>
                  <option value="WHOLESALE">Wholesale</option>
                  <option value="DISTRIBUTOR">Distributor</option>
                </select>
              </div>

              {/* Status */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Relationship Status *
                </label>
                <select
                  {...register('status')}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all cursor-pointer"
                >
                  <option value="LEAD">Lead</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                </select>
              </div>

              {/* Follow-up Date */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Follow-Up Date
                </label>
                <input
                  type="date"
                  {...register('followUpDate')}
                  className="block w-full rounded-lg border border-slate-800 bg-slate-900 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-500 transition-all cursor-pointer"
                />
              </div>

              {/* Address */}
              <div className="space-y-1.5 col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Physical Address *
                </label>
                <textarea
                  rows={3}
                  {...register('address')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 px-3.5 text-slate-200 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.address ? 'border-red-500/50 focus:ring-red-500/30' : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="Plot No. 12, Phase-II, Commercial Hub..."
                />
                {errors.address && <p className="text-xs text-red-400">{errors.address.message}</p>}
              </div>
            </div>

            {/* Actions */}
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
                    <span>{isEditMode ? 'Update Customer' : 'Register Customer'}</span>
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

export default CustomerForm;
