// src/components/ai/tools/ExpensePredictionTool.jsx
import { useState } from "react";
import { Loader2, AlertCircle } from "lucide-react";
import SliderInput from "../../ui/SliderInput";
import { predictExpense } from "../../../lib/api";
import { formatINR } from "../../../lib/finance";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CITY_TIERS = [
  { value: 1, label: "Tier 1 (Metro)" },
  { value: 2, label: "Tier 2" },
  { value: 3, label: "Tier 3" },
];

export default function ExpensePredictionTool() {
  const [monthlyIncome, setMonthlyIncome] = useState(80000);
  const [familySize, setFamilySize] = useState(4);
  const [cityTier, setCityTier] = useState(1);
  const [monthIndex, setMonthIndex] = useState(9);
  const [lag1Expense, setLag1Expense] = useState(52000);
  const [lag2Expense, setLag2Expense] = useState(49000);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handlePredict() {
    setLoading(true);
    setError(null);
    try {
      const res = await predictExpense({
        monthlyIncome: Math.max(monthlyIncome, 1),
        familySize: Math.min(Math.max(familySize, 1), 15),
        cityTier,
        monthIndex,
        lag1Expense: Math.max(lag1Expense, 0),
        lag2Expense: Math.max(lag2Expense, 0),
      });
      setResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <p className="text-navy-400 mb-6">
        Predicts next month's household expense from income, family size, city tier, and your last two months of
        spending — a Gradient Boosting model that also picks up seasonal effects (e.g. festive-month spikes).
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6">
        <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-6 h-fit">
          <SliderInput label="Monthly Income" value={monthlyIncome} onChange={setMonthlyIncome} min={15000} max={500000} step={5000} prefix="₹" />
          <SliderInput label="Family Size" value={familySize} onChange={setFamilySize} min={1} max={10} step={1} />

          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">City Tier</label>
            <div className="grid grid-cols-3 gap-2">
              {CITY_TIERS.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setCityTier(c.value)}
                  className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                    cityTier === c.value ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Month</label>
            <select
              value={monthIndex}
              onChange={(e) => setMonthIndex(Number(e.target.value))}
              className="w-full rounded-lg border border-navy-100 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-gold/50 bg-white"
            >
              {MONTHS.map((m, idx) => (
                <option key={m} value={idx}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <SliderInput label="Last Month's Expense" value={lag1Expense} onChange={setLag1Expense} min={5000} max={300000} step={1000} prefix="₹" />
          <SliderInput label="Two Months Ago" value={lag2Expense} onChange={setLag2Expense} min={5000} max={300000} step={1000} prefix="₹" />

          <button
            onClick={handlePredict}
            disabled={loading}
            className="w-full mt-2 py-2.5 rounded-lg bg-gold text-navy-900 font-semibold text-sm hover:bg-gold-dark transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            Predict Next Month
          </button>

          {error && (
            <div className="flex items-start gap-2 mt-3 text-sm text-loss">
              <AlertCircle size={14} className="mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div>
          {result ? (
            <div className="bg-white rounded-xl2 border border-navy-50 shadow-card p-8 text-center h-fit">
              <p className="text-sm text-navy-400 mb-2">Predicted Expense for {MONTHS[(monthIndex + 1) % 12]}</p>
              <p className="font-display text-5xl font-semibold text-navy-900 fin-num">
                {formatINR(result.predicted_monthly_expense)}
              </p>
              <p className="text-sm text-navy-400 mt-4">
                {result.predicted_monthly_expense > lag1Expense
                  ? `↑ ${formatINR(result.predicted_monthly_expense - lag1Expense)} more than last month`
                  : `↓ ${formatINR(lag1Expense - result.predicted_monthly_expense)} less than last month`}
              </p>
            </div>
          ) : (
            <div className="bg-navy-50 rounded-xl2 p-8 text-center text-navy-400 text-sm h-full flex items-center justify-center">
              Enter your spending history and click Predict.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
