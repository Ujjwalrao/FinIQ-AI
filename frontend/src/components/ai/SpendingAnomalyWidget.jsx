// src/components/ai/SpendingAnomalyWidget.jsx
import { useState } from "react";
import { ShieldCheck, ShieldAlert } from "lucide-react";
import AIWidget from "../ui/AIWidget";
import { useMLPrediction } from "../../lib/useMLPrediction";
import { predictAnomaly } from "../../lib/api";

const CATEGORIES = ["groceries", "dining", "shopping", "utilities", "travel", "entertainment", "healthcare", "rent"];

/**
 * A standalone "check a transaction" widget — not tied to the host
 * calculator's own numbers, since net worth doesn't naturally produce a
 * single transaction. Lets the user spot-check whether a recent purchase
 * looks unusual against typical spending patterns (Isolation Forest).
 */
export default function SpendingAnomalyWidget({ monthlyIncomeDefault = 80000 }) {
  const [amount, setAmount] = useState(12000);
  const [hour, setHour] = useState(14);
  const [category, setCategory] = useState("shopping");
  const [monthlyIncome] = useState(monthlyIncomeDefault);

  // Clamp to the backend's valid bounds (amount > 0, hour 0-23) so a
  // momentarily-empty input field never produces a 422-triggering request.
  const safeAmount = Math.max(amount, 1);
  const safeHour = Math.min(Math.max(hour, 0), 23);
  const amountPctOfIncome = monthlyIncome > 0 ? (safeAmount / monthlyIncome) * 100 : 0;

  const params = { amount: safeAmount, hour: safeHour, amountPctOfIncome, category };
  const { data, loading, error, retry } = useMLPrediction(predictAnomaly, params, { delayMs: 600 });

  return (
    <AIWidget title="AI Spending Check" loading={loading} error={error} onRetry={retry}>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Amount</label>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Hour (0-23)</label>
          <input
            type="number"
            value={hour}
            min={0}
            max={23}
            onChange={(e) => setHour(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c} className="text-navy-900">
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {data && (
        <div className="flex items-center gap-3 bg-white/10 rounded-lg p-3">
          {data.is_anomaly ? (
            <ShieldAlert size={26} className="text-gold flex-shrink-0" />
          ) : (
            <ShieldCheck size={26} className="text-growth flex-shrink-0" />
          )}
          <div>
            <p className="font-semibold text-sm">
              {data.is_anomaly ? "Unusual for this category" : "Looks like normal spending"}
            </p>
            <p className="text-xs text-navy-100/70">Anomaly score: {data.anomaly_score}</p>
          </div>
        </div>
      )}
      <p className="text-xs text-navy-100/40 mt-3">Isolation Forest, unsupervised — flags outliers, not fraud.</p>
    </AIWidget>
  );
}
