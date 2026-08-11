import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

const NotFound: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
      <div className="glass-card max-w-md w-full rounded-2xl p-8 text-center space-y-6 border border-slate-800 shadow-2xl">
        <div className="h-16 w-16 bg-slate-900 border border-slate-800 text-purple-400 rounded-full flex items-center justify-center mx-auto shadow-inner">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h2 className="text-xl font-black text-slate-100 tracking-tight">404 - Page Not Found</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            The endpoint URL or operation sheet you are looking for does not exist in the ERP system directory.
          </p>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-5 py-2.5 font-bold text-xs text-white shadow hover:from-purple-500 hover:to-blue-400 active:scale-[0.98] transition-all cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Dashboard</span>
        </button>
      </div>
    </div>
  );
};

export default NotFound;
