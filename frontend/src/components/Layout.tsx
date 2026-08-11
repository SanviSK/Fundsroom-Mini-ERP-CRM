import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LayoutDashboard, Users, LogOut, User as UserIcon, Shield, Package, FileText } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getRoleColor = (role?: string) => {
    switch (role) {
      case 'ADMIN': return 'text-red-400 bg-red-400/10 border-red-500/20';
      case 'SALES': return 'text-emerald-400 bg-emerald-400/10 border-emerald-500/20';
      case 'WAREHOUSE': return 'text-amber-400 bg-amber-400/10 border-amber-500/20';
      case 'ACCOUNTS': return 'text-blue-400 bg-blue-400/10 border-blue-500/20';
      default: return 'text-slate-400 bg-slate-400/10 border-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 shrink-0 glass-panel border-r border-slate-800/60 flex flex-col">
        {/* Sidebar Header */}
        <div className="p-6 border-b border-slate-900 flex items-center gap-3">
          <div className="h-9 w-9 items-center justify-center flex rounded-lg bg-gradient-to-tr from-purple-600 to-blue-500 shadow-md shadow-purple-500/10">
            <span className="text-sm font-black text-white">FR</span>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white m-0 leading-none">Fundsroom ERP</h1>
            <span className="text-[10px] text-slate-500">Operations Control</span>
          </div>
        </div>

        {/* Sidebar Links */}
        <nav className="flex-1 p-4 space-y-1.5">
          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-purple-600/15 text-purple-400 border-l-2 border-purple-500'
                  : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
              }`
            }
          >
            <LayoutDashboard className="h-4.5 w-4.5" />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/customers"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-purple-600/15 text-purple-400 border-l-2 border-purple-500'
                  : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
              }`
            }
          >
            <Users className="h-4.5 w-4.5" />
            <span>Customers CRM</span>
          </NavLink>

          <NavLink
            to="/products"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-purple-600/15 text-purple-400 border-l-2 border-purple-500'
                  : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
              }`
            }
          >
            <Package className="h-4.5 w-4.5" />
            <span>Products & Stock</span>
          </NavLink>

          <NavLink
            to="/challans"
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-purple-600/15 text-purple-400 border-l-2 border-purple-500'
                  : 'text-slate-400 hover:bg-slate-900/60 hover:text-slate-200'
              }`
            }
          >
            <FileText className="h-4.5 w-4.5" />
            <span>Sales Challans</span>
          </NavLink>
        </nav>

        {/* User Card */}
        <div className="p-4 border-t border-slate-900 bg-slate-950/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300 border border-slate-700">
              <UserIcon className="h-4.5 w-4.5" />
            </div>
            <div className="text-left overflow-hidden">
              <div className="text-xs font-bold text-slate-200 truncate">{user?.name}</div>
              <div className="text-[10px] text-slate-500 truncate">{user?.email}</div>
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${getRoleColor(user?.role)}`}>
              {user?.role}
            </span>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-red-400 transition-colors"
            >
              <LogOut className="h-3 w-3" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="glass-panel border-b border-slate-800/40 py-4 px-6 md:px-8 flex items-center justify-between md:justify-end gap-4 shrink-0">
          <div className="flex items-center gap-2 md:hidden">
            <div className="h-7 w-7 items-center justify-center flex rounded bg-gradient-to-tr from-purple-600 to-blue-500">
              <span className="text-[10px] font-black text-white">FR</span>
            </div>
            <span className="text-sm font-bold">Fundsroom ERP</span>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900/60 border border-slate-800/60 px-3 py-1.5 rounded-lg">
            <Shield className="h-3.5 w-3.5 text-purple-400" />
            <span>Secured Session: <b>{user?.role}</b> privileges</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
