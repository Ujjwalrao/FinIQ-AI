// src/components/calculators/tax/HRACalculator.jsx
import { useMemo, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import SliderInput from "../../ui/SliderInput";
import ResultCard from "../../ui/ResultCard";
import CalculatorShell from "../../ui/CalculatorShell";
import { calculateHRA, formatINR, formatCompactINR } from "../../../lib/finance";

export default function HRACalculator() {
  const [basicSalary, setBasicSalary] = useState(50000);
  const [hraReceived, setHraReceived] = useState(20000);
  const [rentPaid, setRentPaid] = useState(18000);
  const [isMetro, setIsMetro] = useState(true);

  const result = useMemo(() => calculateHRA(basicSalary, hraReceived, rentPaid, isMetro), [basicSalary, hraReceived, rentPaid, isMetro]);

  const chartData = [
    { name: "Actual HRA", value: result.conditions.actualHRA },
    { name: "Rent − 10% Basic", value: result.conditions.rentMinus10PctBasic },
    { name: `${isMetro ? "50%" : "40%"} of Basic`, value: result.conditions.pctOfBasic },
  ];

  return (
    <CalculatorShell
      title="HRA Calculator"
      description="HRA exemption is the smallest of three conditions — see which one is limiting yours."
      inputs={
        <>
          <SliderInput label="Basic Salary (Monthly)" value={basicSalary} onChange={setBasicSalary} min={5000} max={500000} step={1000} prefix="₹" />
          <SliderInput label="HRA Received (Monthly)" value={hraReceived} onChange={setHraReceived} min={0} max={300000} step={500} prefix="₹" />
          <SliderInput label="Rent Paid (Monthly)" value={rentPaid} onChange={setRentPaid} min={0} max={300000} step={500} prefix="₹" />
          <div className="mb-2">
            <label className="text-sm font-medium text-navy-600 mb-2 block">City Type</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setIsMetro(true)}
                className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                  isMetro ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                }`}
              >
                Metro
              </button>
              <button
                onClick={() => setIsMetro(false)}
                className={`py-2 rounded-lg text-sm font-medium border transition-colors ${
                  !isMetro ? "bg-navy-900 text-white border-navy-900" : "bg-white text-navy-600 border-navy-100 hover:bg-navy-50"
                }`}
              >
                Non-metro
              </button>
            </div>
            <p className="text-xs text-navy-400 mt-1.5">Metro: Delhi, Mumbai, Kolkata, Chennai.</p>
          </div>
        </>
      }
      results={
        <>
          <ResultCard label="HRA Exemption" value={formatCompactINR(result.exemption * 12)} sublabel="per year" variant="growth" size="lg" />
          <ResultCard label="Taxable HRA" value={formatCompactINR(result.taxableHRA * 12)} sublabel="per year" variant="loss" />
          <ResultCard label="Monthly Exemption" value={formatINR(result.exemption)} variant="neutral" />
        </>
      }
      chart={
        <>
          <h3 className="text-sm font-semibold uppercase tracking-wide text-steel mb-4">The Three Conditions (lowest wins)</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#D7DEEA" />
              <XAxis type="number" tickFormatter={(v) => formatCompactINR(v)} tick={{ fontSize: 12, fill: "#3D5A80" }} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "#3D5A80" }} width={130} />
              <Tooltip formatter={(value) => formatINR(value)} />
              <Bar dataKey="value" fill="#1B4F72" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </>
      }
      notes={
        <>
          <strong className="text-navy-900">How it's calculated:</strong> HRA exemption = minimum of (a) actual HRA
          received, (b) rent paid minus 10% of basic salary, (c) 50% of basic (metro) or 40% (non-metro). Whatever's
          left of the HRA received is taxable. Applies only under the Old Tax Regime.
        </>
      }
    />
  );
}
