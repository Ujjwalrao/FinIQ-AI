// src/components/calculators/basic/EMICalculator.jsx
import { useEffect, useMemo, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import LoanApprovalWidget from "../../ai/LoanApprovalWidget";
import { calculateEMI, formatINR, formatCompactINR } from "../../../lib/finance";
import { useNLPPrefill, pickPrincipalFromSlots } from "../../../lib/useNLPPrefill";

const COLORS = ["#1B4F72", "#E8B339"];

export default function EMICalculator() {
  const [principal, setPrincipal] = useState(2500000);
  const [rate, setRate] = useState(8.5);
  const [tenureYears, setTenureYears] = useState(20);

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
      title="EMI Calculator"
      description="Find your monthly loan instalment and see exactly how much goes to interest over time."
      inputs={
        <>
          <SliderInput label="Loan Amount" value={principal} onChange={setPrincipal} min={50000} max={20000000} step={10000} prefix="₹" />
          <SliderInput label="Interest Rate (p.a.)" value={rate} onChange={setRate} min={1} max={20} step={0.05} suffix="%" />
          <SliderInput label="Loan Tenure" value={tenureYears} onChange={setTenureYears} min={1} max={30} step={1} suffix=" yrs" />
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
          <strong className="text-navy-900">How it's calculated:</strong> EMI = P × r × (1+r)ⁿ / ((1+r)ⁿ−1), where P is
          principal, r is the monthly interest rate, and n is the number of monthly instalments.
        </>
      }
    />
  );
}
