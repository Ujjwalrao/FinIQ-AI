// src/components/ai/tools/PortfolioOptimizerTool.jsx
import { useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Loader2, AlertCircle } from "lucide-react";
import { optimizePortfolio } from "../../../lib/api";
import { formatPercent } from "../../../lib/finance";

const OBJECTIVES = [
  { value: "max_sharpe", label: "Maximize Sharpe Ratio" },
  { value: "min_volatility", label: "Minimize Volatility" },
  { value: "target_return", label: "Target a Specific Return" },
];

const COLORS = ["#1B4F72", "#16A06B", "#E8B339", "#D64545", "#3D5A80", "#2E6B96", "#0D7A4E"];

export default function PortfolioOptimizerTool() {
  const [objective, setObjective] = useState("max_sharpe");
  const [targetReturn, setTargetReturn] = useState(10);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleOptimize() {
    setLoading(true);
    setError(null);
    try {
      const res = await optimizePortfolio({
        objective,
        targetReturn: objective === "target_return" ? Math.max(targetReturn, 1) / 100 : undefined,
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const pieData = result
    ? Object.entries(result.weights).map(([name, value]) => ({ name: name.replace(/_/g, " "), value }))
    : [];

  return (
    <div>
      <p className="text-navy-400 mb-6">
        Finds the asset allocation across a 7-fund basket (large/mid/small-cap equity, bonds, gold, US equity) that
        best matches your objective, using Markowitz mean-variance optimization on 5 years of price history.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
        <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6 h-fit">
          <label className="text-sm font-medium text-navy-600 mb-2 block">Objective</label>
          <div className="flex flex-col gap-2 mb-4">
            {OBJECTIVES.map((o) => (
              <button
                key={o.value}
                onClick={() => setObjective(o.value)}
                className={`py-2 px-3 rounded-lg text-sm font-medium border text-left transition-colors ${
                  objective === o.value ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                }`}
              >
                {o.label}
              </button>
            ))}
          </div>

          {objective === "target_return" && (
            <div className="mb-4">
              <label className="text-sm font-medium text-navy-600 mb-2 block">Target Annual Return</label>
              <div className="flex items-center rounded-lg border border-navy-100 bg-white overflow-hidden">
                <input
                  type="number"
                  value={targetReturn}
                  onChange={(e) => setTargetReturn(Number(e.target.value) || 0)}
                  className="fin-num w-full px-3 py-2 text-sm outline-none"
                />
                <span className="px-3 text-sm text-navy-400 bg-navy-50 self-stretch flex items-center">%</span>
              </div>
            </div>
          )}

          <button
            onClick={handleOptimize}
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-gold text-navy-900 font-semibold text-sm hover:bg-gold-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Optimize Portfolio
          </button>

          {error && (
            <div className="flex items-start gap-2 mt-3 text-sm text-loss">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {result && (
            <>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-4">
                  <p className="text-xs text-navy-400 uppercase mb-1">Expected Return</p>
                  <p className="fin-num text-xl font-semibold text-growth-dark">{formatPercent(result.expected_annual_return * 100)}</p>
                </div>
                <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-4">
                  <p className="text-xs text-navy-400 uppercase mb-1">Volatility</p>
                  <p className="fin-num text-xl font-semibold text-navy-900">{formatPercent(result.annual_volatility * 100)}</p>
                </div>
                <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-4">
                  <p className="text-xs text-navy-400 uppercase mb-1">Sharpe Ratio</p>
                  <p className="fin-num text-xl font-semibold text-gold-dark">{result.sharpe_ratio}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Recommended Allocation</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={2}>
                      {pieData.map((entry, idx) => (
                        <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => formatPercent(v * 100)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </>
          )}

          {!result && !loading && (
            <div className="bg-navy-50 rounded-xl2 p-8 text-center text-navy-400 text-sm">
              Choose an objective and click Optimize to see the recommended allocation.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
