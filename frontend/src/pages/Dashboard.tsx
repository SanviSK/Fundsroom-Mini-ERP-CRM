import React from 'react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { Shield, Layers, Users, ShoppingBag, FileText, CheckCircle2 } from 'lucide-react';

const Dashboard: React.FC = () => {
  const { user } = useAuth();

  return (
    <Layout>
      <div className="space-y-8">
        {/* Welcome Section */}
        <section className="glass-card glow-blue rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white m-0">
              Welcome back, {user?.name}!
            </h2>
            <p className="text-slate-400 text-sm max-w-2xl">
              You are signed in with access privilege. You can monitor logs, operational metrics, and manage ERP components depending on your access role.
            </p>
          </div>

          <div className="glass-panel border-purple-500/10 rounded-xl p-4 flex items-center gap-3 shrink-0">
            <Shield className="h-8 w-8 text-purple-400" />
            <div>
              <div className="text-xs font-bold text-slate-300">Phase 2 Active</div>
              <div className="text-[10px] text-slate-500">Customer CRM Operational</div>
            </div>
          </div>
        </section>

        {/* System Module Placeholders for Next Phases */}
        <section className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">System Modules</h3>
          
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
              <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400 bg-emerald-500/5 px-2.5 py-0.5 rounded-full border border-emerald-500/15">
                <span>Active (Phase 2)</span>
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

        {/* Phase 2 Verification Metrics */}
        <section className="glass-card rounded-xl p-6 border-slate-800/40">
          <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center gap-2">
            <Layers className="h-4 w-4 text-purple-400" />
            Phase 2 Integration Checklist
          </h3>

          <div className="space-y-3.5 text-xs text-slate-300">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Prisma Schema modified and note creator audits migrated successfully</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Paginated and filtered Customer CRM listing endpoints configured with text indexing search</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Follow-up customer notes addition and tracking endpoints bound directly to JWT creator references</span>
            </div>
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4.5 w-4.5 text-purple-400 shrink-0" />
              <span>Form-handling and schema validations configured using React Hook Form and frontend Zod resolvers</span>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default Dashboard;
