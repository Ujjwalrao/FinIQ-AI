// src/components/calculators/basic/CompoundInterestCalculator.jsx
import { useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateCompoundInterest, formatINR, formatCompactINR } from "../../../lib/finance";

const FREQUENCIES = [
  { label: "Yearly", value: 1 },
  { label: "Half-yearly", value: 2 },
  { label: "Quarterly", value: 4 },
  { label: "Monthly", value: 12 },
];

export default function CompoundInterestCalculator() {
  const [principal, setPrincipal] = useState(100000);
  const [rate, setRate] = useState(10);
  const [years, setYears] = useState(10);
  const [frequency, setFrequency] = useState(1);

  const result = useMemo(() => calculateCompoundInterest(principal, rate, years, frequency), [principal, rate, years, frequency]);

  return (
    <CalculatorShell
      title="Compound Interest Calculator"
      description="See how interest earns interest — the engine behind long-term wealth creation."
      inputs={
        <>
          <SliderInput label="Principal Amount" value={principal} onChange={setPrincipal} min={1000} max={10000000} step={1000} prefix="₹" />
          <SliderInput label="Annual Interest Rate" value={rate} onChange={setRate} min={1} max={25} step={0.25} suffix="%" />
          <SliderInput label="Time Period" value={years} onChange={setYears} min={1} max={40} step={1} suffix=" yrs" />
          <div className="mb-2">
            <label className="text-sm font-medium text-navy-600 mb-2 block">Compounding Frequency</label>
            <div className="grid grid-cols-2 gap-2">
              {FREQUENCIES.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFrequency(f.value)}
                  className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                    frequency === f.value
                      ? "bg-navy-900 text-white border-navy-900"
                      : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </>
      }
      results={
        <>
          <ResultCard label="Maturity Value" value={formatCompactINR(result.amount)} variant="primary" size="lg" />
          <ResultCard label="Principal" value={formatCompactINR(result.principal)} variant="neutral" />
          <ResultCard label="Interest Earned" value={formatCompactINR(result.interest)} variant="growth" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">Compounding Growth</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={result.yearlyGrowth}>
              <defs>
                <linearGradient id="ciValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E8B339" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#E8B339" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis dataKey="year" tickFormatter={(y) => `Yr ${y}`} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} width={70} />
              <Tooltip formatter={(value) => formatINR(value)} labelFormatter={(y) => `Year ${y}`} />
              <Area type="monotone" dataKey="value" name="Value" stroke="#C8941F" fill="url(#ciValue)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> A = P(1 + r/n)ⁿᵗ, where n is the number of
          compounding periods per year. More frequent compounding yields a (slightly) higher return for the same
          nominal rate.
        </>
      }
    />
  );
}
