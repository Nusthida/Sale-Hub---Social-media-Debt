import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const Toast: React.FC = () => {
  const { toast, clearToast } = useStore();
  if (!toast) return null;

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />,
    error: <XCircle className="h-4 w-4 text-rose-400 shrink-0" />,
    warning: <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />,
    info: <Info className="h-4 w-4 text-sky-400 shrink-0" />,
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-[90] flex items-center gap-2.5 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl border border-slate-700 text-xs font-medium transition-all duration-200"
    >
      {iconMap[toast.type]}
      <span className="leading-snug flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={clearToast}
        className="text-slate-400 hover:text-white transition-colors"
        aria-label="ปิดการแจ้งเตือน"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
