// src/components/calculators/other/BreakEvenCalculator.jsx
import { useMemo, useState } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceDot } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateBreakEven, formatINR, formatCompactINR, formatPercent } from "../../../lib/finance";

export default function BreakEvenCalculator() {
  const [fixedCosts, setFixedCosts] = useState(500000);
  const [sellingPrice, setSellingPrice] = useState(500);
  const [variableCost, setVariableCost] = useState(250);

  const result = useMemo(() => calculateBreakEven(fixedCosts, sellingPrice, variableCost), [fixedCosts, sellingPrice, variableCost]);

  const chartData = useMemo(() => {
    if (!result.breakEvenUnits) return [];
    const maxUnits = Math.ceil(result.breakEvenUnits * 2);
    const step = Math.max(1, Math.round(maxUnits / 20));
    const data = [];
    for (let units = 0; units <= maxUnits; units += step) {
      data.push({
        units,
        revenue: Number((units * sellingPrice).toFixed(2)),
        totalCost: Number((fixedCosts + units * variableCost).toFixed(2)),
      });
    }
    return data;
  }, [result.breakEvenUnits, sellingPrice, variableCost, fixedCosts]);

  return (
    <CalculatorShell
      title="Break-even Calculator"
      description="Find the exact number of units you need to sell before your business starts making a profit."
      inputs={
        <>
          <SliderInput label="Fixed Costs" value={fixedCosts} onChange={setFixedCosts} min={10000} max={10000000} step={10000} prefix="₹" helpText="Rent, salaries, and other costs that don't change with output." />
          <SliderInput label="Selling Price per Unit" value={sellingPrice} onChange={setSellingPrice} min={1} max={100000} step={1} prefix="₹" />
          <SliderInput label="Variable Cost per Unit" value={variableCost} onChange={setVariableCost} min={0} max={sellingPrice > 0 ? sellingPrice - 1 : 99999} step={1} prefix="₹" helpText="Raw materials, packaging, per-unit shipping, etc." />
        </>
      }
      results={
        result.error ? (
          <ResultCard label="Error" value={result.error} variant="loss" size="md" />
        ) : (
          <>
            <ResultCard label="Break-even Units" value={result.breakEvenUnits.toLocaleString("en-IN")} variant="primary" size="lg" />
            <ResultCard label="Break-even Revenue" value={formatCompactINR(result.breakEvenRevenue)} variant="neutral" />
            <ResultCard label="Contribution Margin" value={`${formatINR(result.contributionMargin)} (${formatPercent(result.contributionMarginRatio)})`} variant="growth" />
          </>
        )
      }
      chart={
        chartData.length > 0 && (
          <>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Revenue vs Total Cost</h3>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
                <XAxis dataKey="units" tick={{ fontSize: 12, fill: "#3D5A80" }} />
                <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
                <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(u) => `${u} units`} />
                <Legend />
                <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#16A06B" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="totalCost" name="Total Cost" stroke="#D64545" strokeWidth={2} dot={false} />
                <ReferenceDot x={Math.round(result.breakEvenUnits)} y={result.breakEvenRevenue} r={6} fill="#E8B339" stroke="#0B1F3A" />
              </LineChart>
            </ResponsiveContainer>
          </>
        )
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> Break-even units = Fixed Costs ÷
          (Selling Price − Variable Cost per unit). The gold dot marks the point where the revenue and cost lines
          cross — your break-even point.
        </>
      }
    />
  );
}
