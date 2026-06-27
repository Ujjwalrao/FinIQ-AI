// src/components/calculators/tax/IncomeTaxCalculator.jsx
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { compareTaxRegimes, formatINR, formatCompactINR } from "../../../lib/finance";

export default function IncomeTaxCalculator() {
  const [grossIncome, setGrossIncome] = useState(1200000);
  const [deductions, setDeductions] = useState(150000);

  const result = useMemo(() => compareTaxRegimes(grossIncome, deductions), [grossIncome, deductions]);

  const chartData = [
    { name: "Old Regime", tax: result.oldRegime.totalTax, takeHome: result.oldRegime.takeHome },
    { name: "New Regime", tax: result.newRegime.totalTax, takeHome: result.newRegime.takeHome },
  ];

  return (
    <CalculatorShell
      title="Income Tax Calculator (Old vs New Regime)"
      description="Compare your tax liability under both regimes for FY 2024-25 and see which one saves you more."
      inputs={
        <>
          <SliderInput label="Gross Annual Income" value={grossIncome} onChange={setGrossIncome} min={250000} max={10000000} step={10000} prefix="₹" />
          <SliderInput
            label="Total Deductions (80C, 80D, HRA, etc.)"
            value={deductions}
            onChange={setDeductions}
            min={0}
            max={500000}
            step={5000}
            prefix="₹"
            helpText="Only applicable under the Old Regime — the New Regime offers a flat standard deduction instead."
          />
        </>
      }
      results={
        <>
          <ResultCard
            label={`Better Choice: ${result.betterRegime === "old" ? "Old Regime" : "New Regime"}`}
            value={formatCompactINR(result.savings)}
            sublabel="extra savings vs the other regime"
            variant="growth"
            size="lg"
          />
          <ResultCard label="Old Regime Tax" value={formatCompactINR(result.oldRegime.totalTax)} variant="loss" />
          <ResultCard label="New Regime Tax" value={formatCompactINR(result.newRegime.totalTax)} variant="loss" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Tax vs Take-home</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} />
              <Legend />
              <Bar dataKey="tax" name="Tax Payable" fill="#D64545" radius={[4, 4, 0, 0]} />
              <Bar dataKey="takeHome" name="Take Home" fill="#16A06B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Old Regime applies a ₹50,000 standard
          deduction plus your entered deductions across slabs of 5/20/30%. New Regime applies a ₹75,000 standard
          deduction across slabs of 5/10/15/20/30%, with a full Section 87A rebate up to ₹7L taxable income. A 4%
          health & education cess applies in both regimes. This is an estimate — consult a tax professional for
          filing.
        </>
      }
    />
  );
}
