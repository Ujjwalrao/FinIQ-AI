// src/components/calculators/basic/SimpleInterestCalculator.jsx
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateSimpleInterest, formatINR, formatCompactINR } from "../../../lib/finance";

export default function SimpleInterestCalculator() {
  const [principal, setPrincipal] = useState(100000);
  const [rate, setRate] = useState(8);
  const [years, setYears] = useState(5);

  const result = useMemo(() => calculateSimpleInterest(principal, rate, years), [principal, rate, years]);

  const chartData = useMemo(() => {
    const data = [];
    for (let y = 1; y <= years; y++) {
      data.push({ year: y, interest: Number(((principal * rate * y) / 100).toFixed(2)) });
    }
    return data;
  }, [principal, rate, years]);

  return (
    <CalculatorShell
      title="Simple Interest Calculator"
      description="Calculate interest that grows linearly — no compounding, just principal × rate × time."
      inputs={
        <>
          <SliderInput label="Principal Amount" value={principal} onChange={setPrincipal} min={1000} max={10000000} step={1000} prefix="₹" />
          <SliderInput label="Annual Interest Rate" value={rate} onChange={setRate} min={1} max={25} step={0.25} suffix="%" />
          <SliderInput label="Time Period" value={years} onChange={setYears} min={1} max={30} step={1} suffix=" yrs" />
        </>
      }
      results={
        <>
          <ResultCard label="Total Amount" value={formatCompactINR(result.totalAmount)} variant="primary" size="lg" />
          <ResultCard label="Principal" value={formatCompactINR(result.principal)} variant="neutral" />
          <ResultCard label="Interest Earned" value={formatCompactINR(result.interest)} variant="growth" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Interest Accumulation</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Bar dataKey="interest" name="Cumulative Interest" fill="#1B4F72" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> SI = P × R × T / 100, where interest accrues
          at a flat rate on the original principal each year — it never compounds.
        </>
      }
    />
  );
}
