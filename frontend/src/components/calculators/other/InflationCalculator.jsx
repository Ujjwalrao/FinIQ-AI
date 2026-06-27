// src/components/calculators/other/InflationCalculator.jsx
import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateInflation, formatINR, formatCompactINR } from "../../../lib/finance";

export default function InflationCalculator() {
  const [currentAmount, setCurrentAmount] = useState(100000);
  const [inflationPct, setInflationPct] = useState(6);
  const [years, setYears] = useState(10);

  const result = useMemo(() => calculateInflation(currentAmount, inflationPct, years), [currentAmount, inflationPct, years]);

  const chartData = useMemo(() => {
    const data = [];
    for (let y = 0; y <= years; y++) {
      data.push({
        year: y,
        futureCost: Number((currentAmount * Math.pow(1 + inflationPct / 100, y)).toFixed(2)),
        purchasingPower: Number((currentAmount / Math.pow(1 + inflationPct / 100, y)).toFixed(2)),
      });
    }
    return data;
  }, [currentAmount, inflationPct, years]);

  return (
    <CalculatorShell
      title="Inflation Calculator"
      description="See what today's money will cost tomorrow — and how much its value erodes in real terms."
      inputs={
        <>
          <SliderInput label="Current Amount" value={currentAmount} onChange={setCurrentAmount} min={1000} max={10000000} step={1000} prefix="₹" />
          <SliderInput label="Inflation Rate" value={inflationPct} onChange={setInflationPct} min={1} max={15} step={0.5} suffix="%" />
          <SliderInput label="Time Period" value={years} onChange={setYears} min={1} max={40} step={1} suffix=" yrs" />
        </>
      }
      results={
        <>
          <ResultCard label="Future Cost of Today's Amount" value={formatCompactINR(result.futureCost)} variant="loss" size="lg" />
          <ResultCard label="Today's Amount Will Feel Like" value={formatCompactINR(result.futureValueOfMoney)} sublabel="in today's purchasing power" variant="neutral" />
          <ResultCard label="Purchasing Power Lost" value={formatCompactINR(result.purchasingPowerErosion)} variant="loss" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Cost Growth vs Value Erosion</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Line type="monotone" dataKey="futureCost" name="Future Cost" stroke="#D64545" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="purchasingPower" name="Purchasing Power" stroke="#1B4F72" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Future Cost = Amount × (1 + inflation)ⁿ.
          Purchasing Power = Amount ÷ (1 + inflation)ⁿ — the inverse view of how much today's amount would be "worth"
          n years ago in real terms.
        </>
      }
    />
  );
}
