// src/components/ai/tools/ForecastingTool.jsx
import { useEffect, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Loader2, AlertCircle } from "lucide-react";
import { getForecast } from "../../../lib/api";
import { formatCompactINR } from "../../../lib/finance";

const DAY_OPTIONS = [7, 14, 30, 60, 90];

export default function ForecastingTool() {
  const [forecastDays, setForecastDays] = useState(30);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function fetchForecast(days) {
    setLoading(true);
    setError(null);
    try {
      const res = await getForecast(days);
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchForecast(forecastDays);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forecastDays]);

  return (
    <div>
      <p className="text-navy-400 mb-6">
        Projects a price/NAV index forward using {result?.model_used === "prophet" ? "Prophet (trend + seasonality)" : "an LSTM neural network"}{" "}
        trained on historical price data. Useful for sensing direction and typical day-to-day movement — not a trading signal.
      </p>

      <div className="flex items-center gap-2 mb-6">
        {DAY_OPTIONS.map((d) => (
          <button
            key={d}
            onClick={() => setForecastDays(d)}
            className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${
              forecastDays === d ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
            }`}
          >
            {d} days
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-navy-400 text-sm py-8 justify-center">
          <Loader2 size={16} className="animate-spin" />
          Loading forecast...
        </div>
      )}

      {!loading && error && (
        <div className="flex items-start gap-2 text-sm text-loss bg-loss-light rounded-xl2 p-4">
          <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!loading && result && (
        <>
          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-4">
              <p className="text-xs text-navy-400 uppercase mb-1">Model</p>
              <p className="text-lg font-semibold text-navy-900 capitalize">{result.model_used}</p>
            </div>
            <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-4">
              <p className="text-xs text-navy-400 uppercase mb-1">Backtest Accuracy (MAPE)</p>
              <p className="fin-num text-lg font-semibold text-growth-dark">{result.test_mape_pct}%</p>
            </div>
          </div>

          <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Forecasted Path</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={result.forecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#3D5A80" }} minTickGap={30} />
                <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
                <Tooltip formatter={(v) => formatCompactINR(v)} />
                <Line type="monotone" dataKey="forecast_price" name="Forecast" stroke="#0B1F3A" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}
