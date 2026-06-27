// src/components/calculators/loan/LoanEligibilityCalculator.jsx
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateLoanEligibility, formatINR, formatCompactINR } from "../../../lib/finance";

export default function LoanEligibilityCalculator() {
  const [monthlyIncome, setMonthlyIncome] = useState(80000);
  const [existingEMIs, setExistingEMIs] = useState(5000);
  const [rate, setRate] = useState(9);
  const [tenureYears, setTenureYears] = useState(20);
  const [foir, setFoir] = useState(50);

  const result = useMemo(
    () => calculateLoanEligibility(monthlyIncome, existingEMIs, rate, tenureYears * 12, foir),
    [monthlyIncome, existingEMIs, rate, tenureYears, foir]
  );

  const chartData = [
    { name: "Monthly Income", value: monthlyIncome },
    { name: "Existing EMIs", value: existingEMIs },
    { name: "Max New EMI", value: result.maxEMI },
  ];

  return (
    <CalculatorShell
      title="Loan Eligibility Calculator"
      description="Estimate the maximum loan a lender is likely to approve, based on your income and existing obligations."
      inputs={
        <>
          <SliderInput label="Net Monthly Income" value={monthlyIncome} onChange={setMonthlyIncome} min={15000} max={1000000} step={1000} prefix="₹" />
          <SliderInput label="Existing Monthly EMIs" value={existingEMIs} onChange={setExistingEMIs} min={0} max={500000} step={500} prefix="₹" />
          <SliderInput label="Interest Rate (p.a.)" value={rate} onChange={setRate} min={6} max={18} step={0.1} suffix="%" />
          <SliderInput label="Loan Tenure" value={tenureYears} onChange={setTenureYears} min={1} max={30} step={1} suffix=" yrs" />
          <SliderInput
            label="FOIR (lender's max obligation ratio)"
            value={foir}
            onChange={setFoir}
            min={30}
            max={70}
            step={5}
            suffix="%"
            helpText="Most Indian lenders cap total EMIs (existing + new) at 40-60% of net income."
          />
        </>
      }
      results={
        <>
          <ResultCard label="Max Loan Eligible" value={formatCompactINR(result.maxLoanAmount)} variant="primary" size="lg" />
          <ResultCard label="Max EMI You Can Afford" value={formatINR(result.maxEMI)} variant="growth" />
          <ResultCard label="FOIR Used" value={`${foir}%`} variant="neutral" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Income vs Obligations</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis type="number" tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#3D5A80" }} width={140} />
              <Tooltip formatter={(value) => formatINR(value)} />
              <Bar dataKey="value" fill="#1B4F72" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Max affordable EMI = (Net Income × FOIR%) −
          Existing EMIs. That EMI is then converted into a loan amount using the EMI formula in reverse, at your
          chosen rate and tenure. Actual approval also depends on credit score, employment type, and lender policy.
        </>
      }
    />
  );
}
