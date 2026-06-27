// src/components/ui/AIWidget.jsx
import { Sparkles, AlertCircle, Loader2 } from "lucide-react";

/**
 * Consistent shell for every inline "AI" widget embedded in a calculator.
 * Always shows the gold sparkle + "AI Insight" label so these read as a
 * distinct layer from the deterministic calculator math above them.
 */
export default function AIWidget({ title, loading, error, children, onRetry }) {
  return (
    <div className="bg-gradient-to-br from-navy-900 to-navy-700 rounded-xl2 p-5 text-white relative overflow-hidden">
      <div className="flex items-center gap-2 mb-3">
        <span className="flex items-center justify-center w-6 h-6 rounded-md bg-gold/20">
          <Sparkles size={13} className="text-gold" />
        </span>
        <span className="text-xs font-semibold uppercase tracking-wide text-gold">{title}</span>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm text-navy-100/80 py-2">
          <Loader2 size={14} className="animate-spin" />
          Asking the model...
        </div>
      )}

      {!loading && error && (
        <div className="flex items-start gap-2 text-sm text-navy-100/90 py-1">
          <AlertCircle size={14} className="mt-0.5 flex-shrink-0 text-gold" />
          <div>
            <p>{error}</p>
            {onRetry && (
              <button onClick={onRetry} className="text-gold underline text-xs mt-1 hover:text-gold-dark">
                Try again
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && children}
    </div>
  );
}
