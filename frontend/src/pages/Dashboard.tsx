import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, User as UserIcon, Shield, Layers, Users, ShoppingBag, FileText, CheckCircle2 } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      case 'SALES':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'WAREHOUSE':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'ACCOUNTS':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="glass-panel border-b border-slate-800/60 sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 items-center justify-center flex rounded-lg bg-gradient-to-tr from-purple-600 to-blue-500 shadow-md shadow-purple-500/10">
            <span className="text-sm font-black text-white">FR</span>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white m-0 leading-none">Fundsroom ERP</h1>
            <span className="text-[10px] text-slate-400">Operations Control Portal</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 border border-slate-700">
              <UserIcon className="h-4 w-4" />
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-slate-200">{user?.name}</div>
              <div className="text-[10px] text-slate-500">{user?.email}</div>
            </div>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/60 hover:bg-red-950/20 hover:border-red-500/30 hover:text-red-400 px-3 py-1.5 text-xs font-medium text-slate-400 transition-all cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 md:p-8 space-y-8">
        {/* Welcome Section */}
        <section className="glass-card glow-blue rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white m-0">
              Welcome back, {user?.name}!
            </h2>
            <p className="text-slate-400 text-sm max-w-2xl">
              You are signed in with access privilege. You can monitor logs, operational metrics, and manage ERP components depending on your access role.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <span className="text-xs text-slate-500">Access Level:</span>
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${getRoleColor(user?.role)}`}>
                {user?.role}
              </span>
            </div>
          </div>

          <div className="glass-panel border-purple-500/10 rounded-xl p-4 flex items-center gap-3 shrink-0">
            <Shield className="h-8 w-8 text-purple-400" />
            <div>
              <div className="text-xs font-bold text-slate-300">Phase 1 Active</div>
              <div className="text-[10px] text-slate-500">Authentication Loop Verified</div>
            </div>
          </div>
        </section>

        {/* System Module Placeholders for Next Phases */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">System Modules (Upcoming)</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Customer CRM Module Card */}
            <div className="glass-card rounded-xl p-5 border-slate-800/40 relative overflow-hidden group">
              <div className="absolute top-0 right-0 h-16 w-16 bg-slate-900 rounded-bl-full flex items-center justify-center">
                <Users className="h-5 w-5 text-slate-500 group-hover:text-purple-400 transition-colors" />
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">CRM Module</div>
              <h4 className="text-lg font-bold text-slate-200 mb-2">Customers CRM</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Lead tracking, distributor type tagging, GST compliance verification, and timestamped follow-up logs.
              </p>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-purple-400 bg-purple-500/5 px-2.5 py-0.5 rounded-full border border-purple-500/15">
                <span>Phase 2</span>
              </div>
            </div>

            {/* Inventory Module Card */}
            <div className="glass-card rounded-xl p-5 border-slate-800/40 relative overflow-hidden group">
              <div className="absolute top-0 right-0 h-16 w-16 bg-slate-900 rounded-bl-full flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-slate-500 group-hover:text-blue-400 transition-colors" />
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Inventory</div>
              <h4 className="text-lg font-bold text-slate-200 mb-2">Products & Stock</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                SKU registry, live stock counts, low stock indicators, location tracking, and stock movement logs.
              </p>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-blue-400 bg-blue-500/5 px-2.5 py-0.5 rounded-full border border-blue-500/15">
                <span>Phase 3</span>
              </div>
            </div>

            {/* Sales Challan Module Card */}
            <div className="glass-card rounded-xl p-5 border-slate-800/40 relative overflow-hidden group">
              <div className="absolute top-0 right-0 h-16 w-16 bg-slate-900 rounded-bl-full flex items-center justify-center">
                <FileText className="h-5 w-5 text-slate-500 group-hover:text-amber-400 transition-colors" />
              </div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-1">Sales Challan</div>
              <h4 className="text-lg font-bold text-slate-200 mb-2">Challans & Invoices</h4>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                Sequential document generation (CH-2026-XXXX), stock reserve locks, and state workflow updates (DRAFT, CONFIRMED).
              </p>
              <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-amber-400 bg-amber-500/5 px-2.5 py-0.5 rounded-full border border-amber-500/15">
                <span>Phase 4 & 5</span>
              </div>
            </div>
          </div>
        </section>

        {/* Phase 1 Verification Metrics */}
        <section className="glass-card rounded-xl p-6 border-slate-800/40">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-purple-400" />
            Phase 1 Integration Checklist
          </h3>

          <div className="space-y-3.5 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Full Prisma Schema defined and migration applied successfully (5 models)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Express server auth controller configured (`POST /api/auth/login`) with Zod request verification</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Hashed password comparisons executed via `bcryptjs` and session tokens signed using `jsonwebtoken`</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>React Context Authentication State persistence using browser LocalStorage</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Protected Route guards implemented for restricting dashboard routing to active sessions</span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} Fundsroom. All rights reserved. Operations Portal Phase 1 of 5.
      </footer>
    </div>
  );
};

export default Dashboard;
