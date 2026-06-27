// src/components/calculators/basic/SIPCalculator.jsx
import { useEffect, useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import RiskProfileWidget from "../../ai/RiskProfileWidget";
import { calculateSIP, formatINR, formatCompactINR } from "../../../lib/finance";
import { useNLPPrefill } from "../../../lib/useNLPPrefill";

export default function SIPCalculator() {
  const [monthlyInvestment, setMonthlyInvestment] = useState(10000);
  const [returnRate, setReturnRate] = useState(12);
  const [years, setYears] = useState(15);

  const nlpSlots = useNLPPrefill();
  useEffect(() => {
    if (!nlpSlots) return;
    if (nlpSlots.amounts_detected?.length) setMonthlyInvestment(nlpSlots.amounts_detected[0]);
    if (nlpSlots.rate_pct != null) setReturnRate(nlpSlots.rate_pct);
    if (nlpSlots.years != null) setYears(nlpSlots.years);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => calculateSIP(monthlyInvestment, returnRate, years), [monthlyInvestment, returnRate, years]);

  return (
    <CalculatorShell
      title="SIP Calculator"
      description="See how small, regular investments compound into a large corpus over time."
      inputs={
        <>
          <SliderInput label="Monthly Investment" value={monthlyInvestment} onChange={setMonthlyInvestment} min={500} max={200000} step={500} prefix="₹" />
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
                <linearGradient id="sipValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16A06B" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#16A06B" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="sipInvested" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1B4F72" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#1B4F72" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Area type="monotone" dataKey="value" name="Total Value" stroke="#16A06B" fill="url(#sipValue)" strokeWidth={2} />
              <Area type="monotone" dataKey="invested" name="Invested" stroke="#1B4F72" fill="url(#sipInvested)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <div className="mt-6">
            <RiskProfileWidget monthlyAmount={monthlyInvestment} years={years} />
          </div>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Future Value = P × [((1+i)ⁿ−1)/i] × (1+i),
          assuming each instalment is invested at the start of the month and compounds monthly at i = annual return ÷ 12.
        </>
      }
    />
  );
}
