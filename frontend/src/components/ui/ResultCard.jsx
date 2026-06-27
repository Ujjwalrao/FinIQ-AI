// src/components/ui/ResultCard.jsx
import { useEffect, useState } from "react";

/**
 * Displays one result metric as a large mono figure.
 * variant controls accent color: "primary" (navy/gold), "growth" (green), "loss" (red), "neutral"
 * The figure re-mounts its animation key whenever `value` changes, producing the
 * site's signature "tick" — a quiet count-in plus a gold underline sweep.
 */
export default function ResultCard({ label, value, sublabel, variant = "primary", size = "md" }) {
  const [displayKey, setDisplayKey] = useState(0);

  useEffect(() => {
    setDisplayKey((k) => k + 1);
  }, [value]);

  const accentMap = {
    primary: { text: "text-navy-900", underline: "bg-gold" },
    growth: { text: "text-growth-dark", underline: "bg-growth" },
    loss: { text: "text-loss", underline: "bg-loss" },
    neutral: { text: "text-steel", underline: "bg-steel-light" },
  };
  const accent = accentMap[variant] || accentMap.primary;
  const sizeClass = size === "lg" ? "text-3xl md:text-4xl" : size === "sm" ? "text-lg" : "text-2xl";

  return (
    <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-5 flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-navy-400">{label}</span>
      <div key={displayKey} className="animate-tickIn">
        <span className={`fin-num font-semibold ${sizeClass} ${accent.text}`}>{value}</span>
      </div>
      <div className={`h-[2px] w-10 origin-left ${accent.underline} animate-underlineGrow`} key={`underline-${displayKey}`} />
      {sublabel && <span className="text-xs text-navy-400 mt-0.5">{sublabel}</span>}
    </div>
  );
}
