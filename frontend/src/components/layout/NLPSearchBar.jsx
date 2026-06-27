// src/components/layout/NLPSearchBar.jsx
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Sparkles, Loader2, ArrowRight } from "lucide-react";
import { parseNLPQuery } from "../../lib/api";

const PLACEHOLDER_EXAMPLES = [
  "what's my EMI for 30 lakh at 8.5% for 20 years",
  "I want to save 1.2 crore in 15 years, how much SIP do I need monthly",
  "calculate my HRA exemption with basic salary 50000",
  "what is the cagr if 1 lakh grew to 3 lakh in 5 years",
];

export default function NLPSearchBar() {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isFocused, setIsFocused] = useState(false);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const navigate = useNavigate();
  const containerRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDER_EXAMPLES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const parsed = await parseNLPQuery(query.trim());
      setResult(parsed);
      if (!parsed.intent) {
        setError("Couldn't match that to a calculator — try mentioning EMI, SIP, tax, retirement, etc.");
      }
    } catch (err) {
      setError(err.message || "Something went wrong reaching the assistant.");
    } finally {
      setLoading(false);
    }
  }

  function goToCalculator() {
    if (result?.calculator_path) {
      navigate(result.calculator_path, { state: { nlpSlots: result.slots } });
      setIsFocused(false);
      setQuery("");
      setResult(null);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <form onSubmit={handleSubmit} className="relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-100/50" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          placeholder={`Try: "${PLACEHOLDER_EXAMPLES[placeholderIdx]}"`}
          className="w-full bg-navy-700/60 border border-navy-400/30 rounded-lg pl-9 pr-9 py-2 text-sm text-white placeholder-navy-100/40 outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/50 transition-all"
        />
        <Sparkles size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gold" />
      </form>

      {isFocused && (query || loading || result || error) && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-white rounded-xl2 shadow-cardHover border border-navy-50 p-4 z-50 text-navy-900">
          {loading && (
            <div className="flex items-center gap-2 text-sm text-navy-400 py-1">
              <Loader2 size={14} className="animate-spin" />
              Reading your question...
            </div>
          )}

          {!loading && error && <p className="text-sm text-loss">{error}</p>}

          {!loading && result?.intent && (
            <button
              onClick={goToCalculator}
              className="w-full flex items-center justify-between gap-3 p-3 rounded-lg bg-navy-50 hover:bg-navy-100 transition-colors text-left"
            >
              <div>
                <p className="text-xs text-navy-400 mb-0.5">That sounds like:</p>
                <p className="font-semibold text-navy-900">{result.calculator_label}</p>
                {result.slots && (
                  <p className="text-xs text-navy-400 mt-1">
                    {result.slots.amounts_detected?.length > 0 &&
                      `Amounts: ${result.slots.amounts_detected.map((a) => a.toLocaleString("en-IN")).join(", ")} `}
                    {result.slots.rate_pct != null && `· Rate: ${result.slots.rate_pct}% `}
                    {result.slots.years != null && `· ${result.slots.years} yrs`}
                  </p>
                )}
              </div>
              <ArrowRight size={18} className="text-steel flex-shrink-0" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
