// src/components/ui/SliderInput.jsx
import { useEffect, useRef } from "react";

/**
 * A labeled numeric input paired with a range slider, kept in sync.
 * prefix/suffix let callers show ₹, %, yrs, etc.
 */
export default function SliderInput({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  prefix = "",
  suffix = "",
  helpText,
}) {
  const rangeRef = useRef(null);

  useEffect(() => {
    if (rangeRef.current) {
      const pct = ((value - min) / (max - min)) * 100;
      rangeRef.current.style.setProperty("--range-progress", `${pct}%`);
    }
  }, [value, min, max]);

  const handleNumberChange = (e) => {
    const raw = e.target.value;
    if (raw === "") {
      onChange(0);
      return;
    }
    const num = Number(raw);
    if (!Number.isNaN(num)) onChange(num);
  };

  return (
    <div className="mb-5">
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-medium text-navy-600">{label}</label>
        <div className="flex items-center rounded-lg border border-navy-100 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-gold/50">
          {prefix && <span className="px-2 text-sm text-navy-400 bg-navy-50 self-stretch flex items-center">{prefix}</span>}
          <input
            type="number"
            value={value}
            onChange={handleNumberChange}
            className="fin-num w-28 px-2 py-1.5 text-sm text-right outline-none"
            min={min}
            max={max}
            step={step}
          />
          {suffix && <span className="px-2 text-sm text-navy-400 bg-navy-50 self-stretch flex items-center">{suffix}</span>}
        </div>
      </div>
      <input
        ref={rangeRef}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        aria-label={label}
      />
      <div className="flex justify-between text-xs text-navy-400 mt-1">
        <span>
          {prefix}
          {min.toLocaleString("en-IN")}
          {suffix}
        </span>
        <span>
          {prefix}
          {max.toLocaleString("en-IN")}
          {suffix}
        </span>
      </div>
      {helpText && <p className="text-xs text-navy-400 mt-1.5">{helpText}</p>}
    </div>
  );
}
