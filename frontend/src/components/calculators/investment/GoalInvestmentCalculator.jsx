// src/components/calculators/investment/GoalInvestmentCalculator.jsx
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import RiskProfileWidget from "../../ai/RiskProfileWidget";
import { calculateGoalSIP, formatINR, formatCompactINR } from "../../../lib/finance";

export default function GoalInvestmentCalculator() {
  const [goalAmount, setGoalAmount] = useState(2000000);
  const [years, setYears] = useState(10);
  const [returnRate, setReturnRate] = useState(12);
  const [existingLumpsum, setExistingLumpsum] = useState(100000);

  const result = useMemo(
    () => calculateGoalSIP(goalAmount, returnRate, years, existingLumpsum),
    [goalAmount, returnRate, years, existingLumpsum]
  );

  const chartData = [
    { name: "Goal Amount", value: result.goalAmount },
    { name: "From Existing Lumpsum", value: result.fvOfExistingLumpsum },
  ];

  return (
    <CalculatorShell
      title="Goal-based Investment Calculator"
      description="Set a financial goal — a wedding, a home down payment, a child's education — and find the SIP that gets you there."
      inputs={
        <>
          <SliderInput label="Goal Amount" value={goalAmount} onChange={setGoalAmount} min={50000} max={50000000} step={50000} prefix="₹" />
          <SliderInput label="Time to Goal" value={years} onChange={setYears} min={1} max={40} step={1} suffix=" yrs" />
          <SliderInput label="Expected Annual Return" value={returnRate} onChange={setReturnRate} min={1} max={25} step={0.5} suffix="%" />
          <SliderInput label="Existing Lumpsum Saved" value={existingLumpsum} onChange={setExistingLumpsum} min={0} max={goalAmount} step={10000} prefix="₹" />
        </>
      }
      results={
        <>
          <ResultCard label="Required Monthly SIP" value={formatINR(result.requiredMonthlySIP)} variant="primary" size="lg" />
          <ResultCard label="Or, Lumpsum Needed Today" value={formatCompactINR(result.requiredLumpsumToday)} variant="growth" />
          <ResultCard label="Existing Savings Will Grow To" value={formatCompactINR(result.fvOfExistingLumpsum)} variant="neutral" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Goal Coverage</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} />
              <Bar dataKey="value" fill="#1B4F72" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-6">
            <RiskProfileWidget monthlyAmount={result.requiredMonthlySIP} years={years} />
          </div>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Your existing lumpsum is grown forward at
          the expected return to find how much of the goal it already covers. The remaining gap is converted into a
          monthly SIP (or an equivalent one-time lumpsum) using standard annuity-due compounding.
        </>
      }
    />
  );
}
