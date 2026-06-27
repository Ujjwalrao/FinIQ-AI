// src/components/ai/RiskProfileWidget.jsx
import { useState } from "react";
import AIWidget from "../ui/AIWidget";
import { useMLPrediction } from "../../lib/useMLPrediction";
import { predictRiskProfile } from "../../lib/api";

const PROFILE_STYLES = {
  Conservative: { color: "text-steel-light", bar: "33%" },
  Moderate: { color: "text-gold", bar: "66%" },
  Aggressive: { color: "text-growth", bar: "100%" },
};

/**
 * Embedded in investment calculators (SIP, Lumpsum, Goal-investment). Infers
 * the user's risk bucket via K-Means clustering from a few quick questions,
 * which contextualizes whether their chosen return-rate assumption is
 * realistic for someone with their profile.
 *
 * `monthlyAmount` and `years` come from the host calculator so the user
 * doesn't have to re-enter what they already typed above.
 */
export default function RiskProfileWidget({ monthlyAmount, years, monthlyIncomeDefault = 100000 }) {
  const [age, setAge] = useState(30);
  const [monthlyIncome, setMonthlyIncome] = useState(monthlyIncomeDefault);
  const [dependents, setDependents] = useState(0);

  // Clamp to the backend's valid bounds (age 18-100, income > 0, dependents 0-10)
  // so a momentarily-empty input field never produces a 422-triggering request.
  const safeAge = Math.min(Math.max(age, 18), 100);
  const safeMonthlyIncome = Math.max(monthlyIncome, 1);
  const safeDependents = Math.min(Math.max(dependents, 0), 10);
  const safeYears = Math.min(Math.max(years, 0), 60);

  const monthlyInvestmentPctOfIncome = Math.min(100, (monthlyAmount / safeMonthlyIncome) * 100);
  const equityAllocationPct = 70;

  const params = {
    age: safeAge,
    monthlyIncome: safeMonthlyIncome,
    investmentHorizonYears: safeYears,
    equityAllocationPct,
    monthlyInvestmentPctOfIncome,
    dependents: safeDependents,
  };

  const { data, loading, error, retry } = useMLPrediction(predictRiskProfile, params, { delayMs: 600 });
  const style = data ? PROFILE_STYLES[data.risk_profile] || PROFILE_STYLES.Moderate : null;

  return (
    <AIWidget title="AI Risk Profile" loading={loading} error={error} onRetry={retry}>
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Your age</label>
          <input
            type="number"
            value={age}
            onChange={(e) => setAge(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Monthly income</label>
          <input
            type="number"
            value={monthlyIncome}
            onChange={(e) => setMonthlyIncome(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
        <div>
          <label className="text-xs text-navy-100/60 mb-1 block">Dependents</label>
          <input
            type="number"
            value={dependents}
            min={0}
            max={10}
            onChange={(e) => setDependents(Number(e.target.value) || 0)}
            className="fin-num w-full bg-navy-700/50 border border-navy-400/30 rounded-md px-2 py-1.5 text-sm text-white outline-none focus:ring-1 focus:ring-gold/50"
          />
        </div>
      </div>

      {data && (
        <div className="bg-white/10 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold text-sm">
              You look <span className={style.color}>{data.risk_profile}</span>
            </span>
          </div>
          <div className="h-1.5 w-full bg-navy-400/30 rounded-full overflow-hidden">
            <div className={`h-full ${style.color.replace("text-", "bg-")}`} style={{ width: style.bar }} />
          </div>
          <p className="text-xs text-navy-100/70 mt-2">
            Based on this, putting {Math.round(monthlyInvestmentPctOfIncome)}% of your income into this plan over{" "}
            {years} years is {monthlyInvestmentPctOfIncome > 40 ? "fairly aggressive" : "a reasonable commitment"} for
            your profile.
          </p>
        </div>
      )}
      <p className="text-xs text-navy-100/40 mt-3">K-Means clustering on synthetic investor data — a guide, not advice.</p>
    </AIWidget>
  );
}
