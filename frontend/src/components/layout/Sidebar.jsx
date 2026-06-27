// src/components/layout/Sidebar.jsx
import { NavLink } from "react-router-dom";
import { useState } from "react";
import { ChevronDown, Sparkles } from "lucide-react";
import { SECTIONS } from "../../data/calculatorRegistry";

export default function Sidebar({ onNavigate }) {
  const [openSections, setOpenSections] = useState(() => new Set(SECTIONS.map((s) => s.id)));

  const toggleSection = (id) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <nav className="h-full overflow-y-auto py-6 px-4" aria-label="Calculator categories">
      <NavLink
        to="/ai-insights"
        onClick={onNavigate}
        className={({ isActive }) =>
          `flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold mb-4 transition-colors ${
            isActive ? "bg-gold text-navy-900" : "bg-navy-900 text-white hover:bg-navy-700"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Sparkles size={15} className={isActive ? "text-navy-900" : "text-gold"} />
            AI Insights
          </>
        )}
      </NavLink>

      {SECTIONS.map((section) => {
        const isOpen = openSections.has(section.id);
        return (
          <div key={section.id} className="mb-1">
            <button
              onClick={() => toggleSection(section.id)}
              className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold uppercase tracking-wide text-navy-400 hover:text-navy-700 transition-colors"
              aria-expanded={isOpen}
            >
              <span>{section.label}</span>
              <ChevronDown size={14} className={`transition-transform ${isOpen ? "rotate-0" : "-rotate-90"}`} />
            </button>
            {isOpen && (
              <ul className="mb-2">
                {section.calculators.map((calc) => (
                  <li key={calc.id}>
                    <NavLink
                      to={calc.path}
                      onClick={onNavigate}
                      className={({ isActive }) =>
                        `block px-3 py-2 rounded-lg text-sm transition-colors ${
                          isActive
                            ? "bg-navy-900 text-white font-medium"
                            : "text-navy-600 hover:bg-navy-50 hover:text-navy-900"
                        }`
                      }
                    >
                      {calc.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}
