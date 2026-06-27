// src/components/layout/Topbar.jsx
import { Menu, X, TrendingUp } from "lucide-react";
import NLPSearchBar from "./NLPSearchBar";

export default function Topbar({ onMenuToggle, isMenuOpen }) {
  return (
    <header className="sticky top-0 z-30 bg-navy-900 text-white">
      <div className="flex items-center justify-between gap-4 px-4 lg:px-6 h-16">
        <div className="flex items-center gap-3 flex-shrink-0">
          <button
            onClick={onMenuToggle}
            className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-navy-700"
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          >
            {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="flex items-center gap-2">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-gold text-navy-900">
              <TrendingUp size={18} strokeWidth={2.5} />
            </span>
            <span className="font-display text-xl font-semibold tracking-tight hidden sm:inline">
              Fin<span className="text-gold">IQ</span>
            </span>
          </div>
        </div>

        <div className="flex-1 flex justify-center max-w-xl">
          <NLPSearchBar />
        </div>

        <div className="hidden lg:block w-8" />
      </div>
    </header>
  );
}
