// src/components/calculators/loan/GenericLoanCalculator.jsx
import { useEffect, useMemo, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import LoanApprovalWidget from "../../ai/LoanApprovalWidget";
import { calculateEMI, formatINR, formatCompactINR } from "../../../lib/finance";
import { useNLPPrefill, pickPrincipalFromSlots } from "../../../lib/useNLPPrefill";

const COLORS = ["#1B4F72", "#E8B339"];

/**
 * Shared engine for Home / Car / Personal loan calculators.
 * Each concrete page just supplies different titles, defaults, and ranges.
 */
export default function GenericLoanCalculator({
  title,
  description,
  defaultPrincipal,
  principalRange,
  defaultRate,
  rateRange,
  defaultTenureYears,
  tenureRange,
  loanType,
}) {
  const [principal, setPrincipal] = useState(defaultPrincipal);
  const [rate, setRate] = useState(defaultRate);
  const [tenureYears, setTenureYears] = useState(defaultTenureYears);

  const nlpSlots = useNLPPrefill();
  useEffect(() => {
    if (!nlpSlots) return;
    const amount = pickPrincipalFromSlots(nlpSlots);
    if (amount) setPrincipal(amount);
    if (nlpSlots.rate_pct != null) setRate(nlpSlots.rate_pct);
    if (nlpSlots.years != null) setTenureYears(nlpSlots.years);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => calculateEMI(principal, rate, tenureYears * 12), [principal, rate, tenureYears]);

  const pieData = [
    { name: "Principal", value: result.principal },
    { name: "Total Interest", value: result.totalInterest },
  ];

  return (
    <CalculatorShell
      title={title}
      description={description}
      inputs={
        <>
          <SliderInput
            label="Loan Amount"
            value={principal}
            onChange={setPrincipal}
            min={principalRange[0]}
            max={principalRange[1]}
            step={principalRange[2] || 10000}
            prefix="₹"
          />
          <SliderInput label="Interest Rate (p.a.)" value={rate} onChange={setRate} min={rateRange[0]} max={rateRange[1]} step={0.05} suffix="%" />
          <SliderInput
            label="Loan Tenure"
            value={tenureYears}
            onChange={setTenureYears}
            min={tenureRange[0]}
            max={tenureRange[1]}
            step={1}
            suffix=" yrs"
          />
        </>
      }
      results={
        <>
          <ResultCard label="Monthly EMI" value={formatINR(result.emi)} variant="primary" size="lg" />
          <ResultCard label="Total Interest" value={formatCompactINR(result.totalInterest)} variant="loss" />
          <ResultCard label="Total Payment" value={formatCompactINR(result.totalPayment)} variant="neutral" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Principal vs Interest</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={70} outerRadius={100} paddingAngle={2}>
                {pieData.map((entry, idx) => (
                  <Cell key={entry.name} fill={COLORS[idx]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => formatINR(value)} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-6">
            <LoanApprovalWidget loanAmount={principal} tenureMonths={tenureYears * 12} />
          </div>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> EMI = P × r × (1+r)ⁿ / ((1+r)ⁿ−1). Typical{" "}
          {loanType} rates and tenures vary by lender and your credit profile — use this as a planning estimate, not a
          loan offer.
        </>
      }
    />
  );
}
