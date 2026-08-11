import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an uncaught exception:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6">
          <div className="glass-card max-w-lg w-full rounded-2xl p-8 text-center space-y-6 border border-red-500/20 shadow-2xl">
            <div className="h-16 w-16 bg-red-500/10 border border-red-500/25 text-red-400 rounded-full flex items-center justify-center mx-auto shadow-inner animate-pulse">
              <ShieldAlert className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-slate-100 tracking-tight">System Exception Detected</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                An unexpected component crash occurred in the application layer. The details have been logged to the dev console.
              </p>
            </div>
            {this.state.error && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 text-left text-[10px] font-mono text-rose-400 overflow-x-auto max-h-32 scrollbar-thin">
                {this.state.error.toString()}
              </div>
            )}
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-blue-500 px-5 py-2.5 font-bold text-xs text-white shadow hover:from-purple-500 hover:to-blue-400 active:scale-[0.98] transition-all cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reload Portal Session</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
