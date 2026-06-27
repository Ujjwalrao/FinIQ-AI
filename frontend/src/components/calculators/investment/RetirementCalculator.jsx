// src/components/calculators/investment/RetirementCalculator.jsx
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateRetirementPlan, formatINR, formatCompactINR } from "../../../lib/finance";

export default function RetirementCalculator() {
  const [currentAge, setCurrentAge] = useState(30);
  const [retirementAge, setRetirementAge] = useState(60);
  const [lifeExpectancy, setLifeExpectancy] = useState(85);
  const [currentMonthlyExpense, setCurrentMonthlyExpense] = useState(50000);
  const [inflationPct, setInflationPct] = useState(6);
  const [preReturn, setPreReturn] = useState(12);
  const [postReturn, setPostReturn] = useState(7);
  const [currentSavings, setCurrentSavings] = useState(500000);

  const result = useMemo(
    () =>
      calculateRetirementPlan({
        currentAge,
        retirementAge,
        lifeExpectancy,
        currentMonthlyExpense,
        inflationPct,
        preRetirementReturnPct: preReturn,
        postRetirementReturnPct: postReturn,
        currentSavings,
      }),
    [currentAge, retirementAge, lifeExpectancy, currentMonthlyExpense, inflationPct, preReturn, postReturn, currentSavings]
  );

  const chartData = [
    { name: "Corpus Required", value: result.corpusRequired },
    { name: "From Current Savings", value: result.fvCurrentSavings },
    { name: "Gap to Fill", value: result.netCorpusNeeded },
  ];

  return (
    <CalculatorShell
      title="Retirement Planning Calculator"
      description="Work out the corpus you'll need at retirement, and the monthly SIP required to get there."
      inputs={
        <>
          <SliderInput label="Current Age" value={currentAge} onChange={setCurrentAge} min={18} max={65} step={1} suffix=" yrs" />
          <SliderInput label="Retirement Age" value={retirementAge} onChange={setRetirementAge} min={Math.max(currentAge + 1, 40)} max={75} step={1} suffix=" yrs" />
          <SliderInput label="Life Expectancy" value={lifeExpectancy} onChange={setLifeExpectancy} min={Math.max(retirementAge + 1, 70)} max={100} step={1} suffix=" yrs" />
          <SliderInput label="Current Monthly Expense" value={currentMonthlyExpense} onChange={setCurrentMonthlyExpense} min={5000} max={1000000} step={1000} prefix="₹" />
          <SliderInput label="Inflation Rate" value={inflationPct} onChange={setInflationPct} min={2} max={10} step={0.5} suffix="%" />
          <SliderInput label="Pre-retirement Return" value={preReturn} onChange={setPreReturn} min={6} max={18} step={0.5} suffix="%" />
          <SliderInput label="Post-retirement Return" value={postReturn} onChange={setPostReturn} min={4} max={12} step={0.5} suffix="%" />
          <SliderInput label="Current Retirement Savings" value={currentSavings} onChange={setCurrentSavings} min={0} max={50000000} step={50000} prefix="₹" />
        </>
      }
      results={
        <>
          <ResultCard label="Corpus Required" value={formatCompactINR(result.corpusRequired)} variant="primary" size="lg" />
          <ResultCard label="Required Monthly SIP" value={formatINR(result.requiredMonthlySIP)} variant="growth" />
          <ResultCard label="Future Monthly Expense" value={formatINR(result.futureMonthlyExpense)} variant="loss" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Corpus Breakdown</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis type="number" tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#3D5A80" }} width={150} />
              <Tooltip formatter={(value) => formatINR(value)} />
              <Bar dataKey="value" fill="#1B4F72" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Your current expense is inflated forward to
          retirement age, then treated as an annuity to be paid out over your retirement years at a real
          (inflation-adjusted) rate of return. Your current savings are grown forward and subtracted from the
          required corpus; the gap is converted into a monthly SIP target.
        </>
      }
    />
  );
}
