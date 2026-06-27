// src/components/calculators/basic/LumpsumCalculator.jsx
import { useEffect, useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import RiskProfileWidget from "../../ai/RiskProfileWidget";
import { calculateLumpsum, formatINR, formatCompactINR } from "../../../lib/finance";
import { useNLPPrefill, pickPrincipalFromSlots } from "../../../lib/useNLPPrefill";

export default function LumpsumCalculator() {
  const [principal, setPrincipal] = useState(500000);
  const [returnRate, setReturnRate] = useState(12);
  const [years, setYears] = useState(10);

  const nlpSlots = useNLPPrefill();
  useEffect(() => {
    if (!nlpSlots) return;
    const amount = pickPrincipalFromSlots(nlpSlots);
    if (amount) setPrincipal(amount);
    if (nlpSlots.rate_pct != null) setReturnRate(nlpSlots.rate_pct);
    if (nlpSlots.years != null) setYears(nlpSlots.years);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => calculateLumpsum(principal, returnRate, years), [principal, returnRate, years]);

  return (
    <CalculatorShell
      title="Lumpsum Calculator"
      description="Project the future value of a one-time investment at a given rate of return."
      inputs={
        <>
          <SliderInput label="Investment Amount" value={principal} onChange={setPrincipal} min={10000} max={10000000} step={10000} prefix="₹" />
          <SliderInput label="Expected Annual Return" value={returnRate} onChange={setReturnRate} min={1} max={30} step={0.5} suffix="%" />
          <SliderInput label="Investment Period" value={years} onChange={setYears} min={1} max={40} step={1} suffix=" yrs" />
        </>
      }
      results={
        <>
          <ResultCard label="Future Value" value={formatCompactINR(result.futureValue)} variant="primary" size="lg" />
          <ResultCard label="Invested Amount" value={formatCompactINR(result.investedAmount)} variant="neutral" />
          <ResultCard label="Estimated Returns" value={formatCompactINR(result.estimatedReturns)} variant="growth" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Growth Over Time</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={result.yearlyGrowth}>
              <defs>
                <linearGradient id="lumpsumValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16A06B" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#16A06B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Area type="monotone" dataKey="value" name="Future Value" stroke="#16A06B" fill="url(#lumpsumValue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <div className="mt-6">
            <RiskProfileWidget monthlyAmount={principal / 12} years={years} />
          </div>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Future Value = P × (1+r)ⁿ, where P is the
          one-time investment, r is the annual return rate, and n is the number of years.
        </>
      }
    />
  );
}
