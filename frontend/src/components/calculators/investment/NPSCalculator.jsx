// src/components/calculators/investment/NPSCalculator.jsx
import { useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateNPS, formatINR, formatCompactINR } from "../../../lib/finance";

export default function NPSCalculator() {
  const [monthlyContribution, setMonthlyContribution] = useState(5000);
  const [currentAge, setCurrentAge] = useState(30);
  const [retirementAge, setRetirementAge] = useState(60);
  const [returnRate, setReturnRate] = useState(10);
  const [annuityPct, setAnnuityPct] = useState(40);

  const result = useMemo(
    () => calculateNPS(monthlyContribution, currentAge, retirementAge, returnRate, annuityPct, 6),
    [monthlyContribution, currentAge, retirementAge, returnRate, annuityPct]
  );

  return (
    <CalculatorShell
      title="NPS Calculator"
      description="National Pension System — estimate your retirement corpus, lump-sum withdrawal, and monthly pension."
      inputs={
        <>
          <SliderInput label="Monthly Contribution" value={monthlyContribution} onChange={setMonthlyContribution} min={500} max={100000} step={500} prefix="₹" />
          <SliderInput label="Current Age" value={currentAge} onChange={setCurrentAge} min={18} max={59} step={1} suffix=" yrs" />
          <SliderInput label="Retirement Age" value={retirementAge} onChange={setRetirementAge} min={Math.max(currentAge + 1, 50)} max={70} step={1} suffix=" yrs" />
          <SliderInput label="Expected Return (p.a.)" value={returnRate} onChange={setReturnRate} min={5} max={15} step={0.5} suffix="%" />
          <SliderInput
            label="Annuitization at Retirement"
            value={annuityPct}
            onChange={setAnnuityPct}
            min={40}
            max={100}
            step={5}
            suffix="%"
            helpText="At least 40% of the corpus must be used to buy an annuity (pension); the rest can be withdrawn as a lump sum."
          />
        </>
      }
      results={
        <>
          <ResultCard label="Total Corpus at Retirement" value={formatCompactINR(result.totalCorpus)} variant="primary" size="lg" />
          <ResultCard label="Lump-sum Withdrawal" value={formatCompactINR(result.lumpsumWithdrawal)} variant="growth" />
          <ResultCard label="Estimated Monthly Pension" value={formatINR(result.monthlyPension)} variant="neutral" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Corpus Growth</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={result.yearlyGrowth}>
              <defs>
                <linearGradient id="npsValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#16A06B" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#16A06B" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Area type="monotone" dataKey="value" name="Corpus" stroke="#16A06B" fill="url(#npsValue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Monthly contributions compound like a SIP
          until retirement. The corpus then splits per your annuitization %: the annuity portion buys a pension at an
          assumed annuity rate of 6% p.a., and the remainder can be withdrawn as a lump sum.
        </>
      }
    />
  );
}
