import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={onCancel}
      />

      {/* Modal Content Card */}
      <div className="glass-card max-w-md w-full rounded-2xl p-6 border border-slate-800 shadow-2xl relative z-10 space-y-5 animate-in fade-in zoom-in duration-200">
        
        {/* Close Button */}
        <button
          onClick={onCancel}
          className="absolute right-4 top-4 text-slate-500 hover:text-slate-300 transition-colors p-1.5 rounded-lg hover:bg-slate-900/60 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header Alert */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 bg-amber-500/10 border border-amber-500/20 text-amber-500 rounded-full flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h3 className="text-base font-bold text-slate-100">{title}</h3>
        </div>

        {/* Message Description */}
        <p className="text-xs text-slate-400 leading-relaxed select-text">
          {message}
        </p>

        {/* Buttons footer */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={onCancel}
            className="rounded-lg border border-slate-850 bg-slate-900/40 hover:bg-slate-900/80 px-4.5 py-2 text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className="rounded-lg bg-rose-600 hover:bg-rose-500 px-4.5 py-2 text-xs font-bold text-white shadow-lg active:scale-[0.98] transition-all cursor-pointer"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
