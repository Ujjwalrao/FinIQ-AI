// src/components/calculators/other/CurrencyConverter.jsx
import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, RefreshCw, AlertCircle } from "lucide-react";
import ResultCard from "../../ui/ResultCard";

// Free, no-API-key exchange rate API: https://www.exchangerate-api.com/docs/free
const RATES_API = "https://open.er-api.com/v6/latest/";

const POPULAR_CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY", "AUD", "CAD", "SGD", "AED", "CNY"];

export default function CurrencyConverter() {
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("INR");
  const [amount, setAmount] = useState(100);
  const [rates, setRates] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchRates = async (base) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${RATES_API}${base}`);
      if (!res.ok) throw new Error("Network response was not ok");
      const data = await res.json();
      if (data.result !== "success") throw new Error("API returned an error");
      setRates(data.rates);
      setLastUpdated(data.time_last_update_utc);
    } catch (err) {
      setError("Couldn't fetch live rates right now. Showing last known data if available.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRates(fromCurrency);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromCurrency]);

  const convertedAmount = useMemo(() => {
    if (!rates || !rates[toCurrency]) return null;
    return amount * rates[toCurrency];
  }, [rates, toCurrency, amount]);

  const swapCurrencies = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  return (
    <div className="animate-tickIn">
      <header className="mb-6">
        <h1 className="font-display text-3xl text-navy-900 font-semibold">Currency Converter</h1>
        <p className="text-navy-400 mt-1.5 max-w-2xl">Live exchange rates, updated regularly via a free public rates API.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
        <section className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6 h-fit">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Convert</h2>

          <div className="mb-4">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Amount</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 0)}
              className="fin-num w-full rounded-lg border border-navy-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold/50"
            />
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-end mb-4">
            <div>
              <label className="text-sm font-medium text-navy-600 mb-2 block">From</label>
              <select
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
                className="w-full rounded-lg border border-navy-100 px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-gold/50 bg-white"
              >
                {POPULAR_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              onClick={swapCurrencies}
              className="p-2 rounded-lg border border-navy-100 hover:bg-navy-50 mb-0.5"
              aria-label="Swap currencies"
            >
              <ArrowLeftRight size={16} className="text-navy-600" />
            </button>
            <div>
              <label className="text-sm font-medium text-navy-600 mb-2 block">To</label>
              <select
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
                className="w-full rounded-lg border border-navy-100 px-2 py-2 text-sm outline-none focus:ring-2 focus:ring-gold/50 bg-white"
              >
                {POPULAR_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            onClick={() => fetchRates(fromCurrency)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-navy-100 text-sm text-navy-600 hover:bg-navy-50 transition-colors"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh rates
          </button>

          {lastUpdated && <p className="text-xs text-navy-400 mt-3">Last updated: {lastUpdated}</p>}
        </section>

        <section className="flex flex-col gap-6">
          {error && (
            <div className="flex items-start gap-2 bg-gold-light border border-gold/40 rounded-xl2 p-4 text-sm text-navy-700">
              <AlertCircle size={16} className="mt-0.5 flex-shrink-0 text-gold-dark" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ResultCard
              label="Converted Amount"
              value={
                convertedAmount !== null
                  ? `${convertedAmount.toLocaleString("en-IN", { maximumFractionDigits: 2 })} ${toCurrency}`
                  : loading
                  ? "Loading..."
                  : "—"
              }
              variant="primary"
              size="lg"
            />
            <ResultCard
              label="Exchange Rate"
              value={rates && rates[toCurrency] ? `1 ${fromCurrency} = ${rates[toCurrency].toFixed(4)} ${toCurrency}` : "—"}
              variant="neutral"
            />
          </div>

          <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Quick Reference (1 {fromCurrency})</h3>
            {rates ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {POPULAR_CURRENCIES.filter((c) => c !== fromCurrency).map((c) => (
                  <div key={c} className="flex justify-between items-center bg-navy-50 rounded-lg px-3 py-2">
                    <span className="text-sm text-navy-600">{c}</span>
                    <span className="fin-num text-sm font-medium text-navy-900">{rates[c] ? rates[c].toFixed(2) : "—"}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-navy-400">{loading ? "Fetching live rates…" : "No rate data available."}</p>
            )}
          </div>

          <div className="bg-navy-50 rounded-xl2 p-5 text-sm text-navy-600 leading-relaxed">
            <strong className="text-navy-900">Data source:</strong> Rates are fetched from a free, no-API-key
            exchange rate service (open.er-api.com), refreshed roughly every 24 hours. For trading or large transfers,
            always confirm the live rate with your bank or forex provider — small spreads apply.
          </div>
        </section>
      </div>
    </div>
  );
}
