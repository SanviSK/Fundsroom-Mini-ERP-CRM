import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import client from '../api/client';
import { Mail, Lock, LogIn, AlertCircle, Check } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormInputs = z.infer<typeof loginSchema>;

const Login: React.FC = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [apiError, setApiError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormInputs>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: LoginFormInputs) => {
    setApiError(null);
    setIsSubmitting(true);
    try {
      const response = await client.post('/auth/login', data);
      const { token, user } = response.data;
      login(token, user);
      navigate('/dashboard');
    } catch (err: any) {
      if (err.response && err.response.data && err.response.data.message) {
        setApiError(err.response.data.message);
      } else {
        setApiError('Unable to connect to server. Please check if backend is running.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper function to quickly fill test credentials
  const fillCredentials = (email: string, pass: string) => {
    setValue('email', email);
    setValue('password', pass);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-12">
      {/* Decorative Blur Background Blobs */}
      <div className="absolute top-1/4 left-1/4 h-[300px] w-[300px] rounded-full bg-purple-600 opacity-20 blur-[100px] animate-pulse-slow"></div>
      <div className="absolute bottom-1/4 right-1/4 h-[350px] w-[350px] rounded-full bg-blue-600 opacity-20 blur-[120px] animate-pulse-slow"></div>

      <div className="z-10 w-full max-w-md">
        {/* Brand/Logo Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-purple-600 to-blue-500 shadow-lg shadow-purple-500/20">
            <span className="text-xl font-black text-white">FR</span>
          </div>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white">
            Fundsroom Portal
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Mini ERP + CRM Operations Hub
          </p>
        </div>

        {/* Glassmorphic Card Container */}
        <div className="glass-card glow-purple rounded-2xl p-8 shadow-2xl backdrop-blur-md">
          <h2 className="mb-6 text-xl font-bold text-slate-100">Sign In</h2>

          {apiError && (
            <div className="mb-5 flex items-start gap-3 rounded-lg border border-red-500/20 bg-red-950/40 p-4 text-sm text-red-400">
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>{apiError}</div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Mail className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  type="email"
                  {...register('email')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.email
                      ? 'border-red-500/50 focus:ring-red-500/30'
                      : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="name@company.com"
                />
              </div>
              {errors.email && (
                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Lock className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  type="password"
                  {...register('password')}
                  className={`block w-full rounded-lg border bg-slate-900/60 py-2.5 pl-10 pr-4 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:border-transparent transition-all ${
                    errors.password
                      ? 'border-red-500/50 focus:ring-red-500/30'
                      : 'border-slate-800 focus:ring-purple-500/30 focus:border-purple-500'
                  }`}
                  placeholder="••••••••"
                />
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="relative w-full flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 py-3 font-semibold text-white shadow-lg hover:from-purple-500 hover:to-blue-400 focus:outline-none focus:ring-2 focus:ring-purple-500/40 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <>
                  <LogIn className="h-5 w-5" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Demo Helper Panel */}
        <div className="mt-6 glass-panel rounded-xl p-5 shadow-lg">
          <h3 className="text-xs font-bold uppercase tracking-wider text-purple-400 mb-3 flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-purple-400" />
            Test Credentials (Click to fill)
          </h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => fillCredentials('admin@fundsroom.com', 'AdminPass123')}
              className="flex flex-col items-start rounded bg-slate-900/80 p-2 text-left hover:bg-slate-800/80 transition-colors border border-slate-800"
            >
              <span className="font-bold text-slate-300">Admin Role</span>
              <span className="text-[10px] text-slate-500">admin@fundsroom.com</span>
            </button>
            <button
              onClick={() => fillCredentials('sales@fundsroom.com', 'SalesPass123')}
              className="flex flex-col items-start rounded bg-slate-900/80 p-2 text-left hover:bg-slate-800/80 transition-colors border border-slate-800"
            >
              <span className="font-bold text-slate-300">Sales Role</span>
              <span className="text-[10px] text-slate-500">sales@fundsroom.com</span>
            </button>
            <button
              onClick={() => fillCredentials('warehouse@fundsroom.com', 'WarehousePass123')}
              className="flex flex-col items-start rounded bg-slate-900/80 p-2 text-left hover:bg-slate-800/80 transition-colors border border-slate-800"
            >
              <span className="font-bold text-slate-300">Warehouse Role</span>
              <span className="text-[10px] text-slate-500">warehouse@fundsroom.com</span>
            </button>
            <button
              onClick={() => fillCredentials('accounts@fundsroom.com', 'AccountsPass123')}
              className="flex flex-col items-start rounded bg-slate-900/80 p-2 text-left hover:bg-slate-800/80 transition-colors border border-slate-800"
            >
              <span className="font-bold text-slate-300">Accounts Role</span>
              <span className="text-[10px] text-slate-500">accounts@fundsroom.com</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
