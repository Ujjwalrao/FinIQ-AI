// src/components/calculators/investment/CAGRCalculator.jsx
import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateCAGR, formatINR, formatCompactINR, formatPercent } from "../../../lib/finance";

export default function CAGRCalculator() {
  const [initialValue, setInitialValue] = useState(100000);
  const [finalValue, setFinalValue] = useState(250000);
  const [years, setYears] = useState(5);

  const result = useMemo(() => calculateCAGR(initialValue, finalValue, years), [initialValue, finalValue, years]);

  const chartData = useMemo(() => {
    const data = [];
    const rate = result.cagrPct / 100;
    for (let y = 0; y <= years; y++) {
      data.push({ year: y, value: Number((initialValue * Math.pow(1 + rate, y)).toFixed(2)) });
    }
    return data;
  }, [initialValue, years, result.cagrPct]);

  return (
    <CalculatorShell
      title="CAGR Calculator"
      description="Compound Annual Growth Rate — the smoothed, year-over-year rate that takes an investment from start to end value."
      inputs={
        <>
          <SliderInput label="Initial Value" value={initialValue} onChange={setInitialValue} min={1000} max={10000000} step={1000} prefix="₹" />
          <SliderInput label="Final Value" value={finalValue} onChange={setFinalValue} min={1000} max={50000000} step={1000} prefix="₹" />
          <SliderInput label="Holding Period" value={years} onChange={setYears} min={1} max={30} step={1} suffix=" yrs" />
        </>
      }
      results={
        <>
          <ResultCard label="CAGR" value={formatPercent(result.cagrPct)} variant="primary" size="lg" />
          <ResultCard label="Absolute Return" value={formatPercent(result.absoluteReturnPct)} variant="neutral" />
          <ResultCard label="Total Gain" value={formatCompactINR(result.totalGain)} variant="growth" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Smoothed Growth Path</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Line type="monotone" dataKey="value" name="Value at CAGR" stroke="#0B1F3A" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> CAGR = (Final Value ÷ Initial Value)^(1/n) −
          1. Unlike absolute return, CAGR smooths out volatility into a single, comparable annual growth rate — useful
          for comparing investments of different durations.
        </>
      }
    />
  );
}
